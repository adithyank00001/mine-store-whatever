import "server-only";

import DodoPayments from "dodopayments";

import { DODO_CHECKOUT_CUSTOMIZATION } from "@/lib/billing/dodo-checkout-theme";
import { serverEnv } from "@/lib/env.server";
import {
  metaAttributionToMetadata,
  type MetaAttribution,
} from "@/lib/meta/attribution";
import type { StoreProductConfig } from "@/lib/store/product-content";
import {
  getStoreProductBySlug,
  getStoreProductForPurchaseSlug,
  getStoreProductPath,
  LIVE_ADS_PRODUCT_SLUG,
  storeProduct,
} from "@/lib/store/products";
import { ApiValidationError } from "@/lib/validation/errors";

export type DodoEnvironment = "test_mode" | "live_mode";

export function getDodoEnvironment(): DodoEnvironment {
  return serverEnv.dodoPaymentsEnvironment === "live_mode"
    ? "live_mode"
    : "test_mode";
}

export function createDodoPaymentsClient() {
  const apiKey = serverEnv.dodoPaymentsApiKey;
  if (!apiKey) {
    throw new ApiValidationError(
      "DODO_NOT_CONFIGURED",
      "Payments are not configured yet. Please contact support.",
      503,
    );
  }

  return new DodoPayments({
    bearerToken: apiKey,
    environment: getDodoEnvironment(),
  });
}

/** Canonical store slug -> Dodo product ID from env / product config. */
export function getDodoProductIdForSlug(slug: string): string {
  const clean = slug.trim();
  const product = getStoreProductBySlug(clean);
  const configOverride = product?.dodoProductId?.trim();
  if (configOverride) {
    return configOverride;
  }

  if (clean === LIVE_ADS_PRODUCT_SLUG || clean === "poster-pack") {
    const productId = serverEnv.dodoStoreProductId?.trim();
    if (productId) return productId;
    throw new ApiValidationError(
      "DODO_STORE_PRODUCT_NOT_CONFIGURED",
      "Store product is not configured yet. Add DODO_STORE_PRODUCT_ID to env.",
      503,
    );
  }

  if (clean === "1m-reels-bundle" || clean === "sample-product") {
    const productId = serverEnv.dodoReelsProductId?.trim();
    if (productId) return productId;
    throw new ApiValidationError(
      "DODO_REELS_PRODUCT_NOT_CONFIGURED",
      "Reels bundle product is not configured yet. Add DODO_REELS_PRODUCT_ID to env.",
      503,
    );
  }

  throw new ApiValidationError(
    "DODO_PRODUCT_NOT_CONFIGURED",
    `No Dodo product ID configured for "${clean}".`,
    503,
  );
}

/** Map of configured Dodo product IDs -> canonical ByePanda store slugs. */
export function getConfiguredDodoStoreProductIds(): Map<string, string> {
  const map = new Map<string, string>();
  const kidsId = serverEnv.dodoStoreProductId?.trim();
  if (kidsId) {
    map.set(kidsId, LIVE_ADS_PRODUCT_SLUG);
  }
  const reelsId = serverEnv.dodoReelsProductId?.trim();
  if (reelsId) {
    map.set(reelsId, "1m-reels-bundle");
  }
  return map;
}

/**
 * Strictly resolve a Dodo payment (from verify or webhook) to a ByePanda product.
 * Prevents fulfilling orders from other stores/brands on the same Dodo account.
 */
export function resolveStoreProductFromDodoPayment(input: {
  productCart?: Array<{ product_id: string; quantity: number }> | null;
  metadata?: Record<string, unknown> | null;
}): { product: StoreProductConfig; dodoProductId: string } | null {
  const metadata = input.metadata ?? {};
  const metaStore =
    typeof metadata.store === "string"
      ? metadata.store.trim().toLowerCase()
      : "";
  if (metaStore && metaStore !== "byepanda") {
    return null;
  }

  const configuredMap = getConfiguredDodoStoreProductIds();
  const cart = input.productCart ?? [];
  if (cart.length === 0) {
    return null;
  }

  for (const item of cart) {
    const mappedSlug = configuredMap.get(item.product_id);
    if (mappedSlug) {
      const product = getStoreProductForPurchaseSlug(mappedSlug);
      if (product) {
        return { product, dodoProductId: item.product_id };
      }
    }
  }

  return null;
}

export function getStoreCheckoutCustomization(
  product?: Pick<StoreProductConfig, "slug">,
) {
  const payButtonText =
    product?.slug === LIVE_ADS_PRODUCT_SLUG
      ? "Get Instant Access"
      : "Complete Purchase";

  return {
    ...DODO_CHECKOUT_CUSTOMIZATION,
    show_order_details: false,
    theme_config: {
      ...DODO_CHECKOUT_CUSTOMIZATION.theme_config,
      pay_button_text: payButtonText,
    },
  } as typeof DODO_CHECKOUT_CUSTOMIZATION;
}

/**
 * Low-friction USA checkout: name + email + ZIP + card/Apple Pay/Google Pay.
 */
const STORE_US_CHECKOUT = {
  minimal_address: true,
  billing_address: { country: "US" as const },
  billing_currency: "USD" as const,
  feature_flags: {
    allow_phone_number_collection: false,
    require_phone_number: false,
    allow_tax_id: false,
    require_tax_id: false,
    allow_discount_code: false,
    allow_currency_selection: false,
    allow_customer_editing_country: true,
    allow_customer_editing_tax_id: false,
    allow_customer_editing_business_name: false,
    redirect_immediately: true,
  },
};

/**
 * Guest checkout for ByePanda USA digital store products.
 * Returns a Dodo hosted checkout URL (test_mode or live_mode from env).
 */
export async function createStoreDodoCheckoutSession(input: {
  origin: string;
  slug?: string;
  quantity?: number;
  selections?: Record<string, string>;
  attribution?: MetaAttribution;
}) {
  const requestedSlug = input.slug?.trim() ?? "";
  const product = requestedSlug
    ? getStoreProductBySlug(requestedSlug)
    : storeProduct;
  if (!product) {
    throw new ApiValidationError("UNKNOWN_PRODUCT", "Unknown product.", 400);
  }

  const client = createDodoPaymentsClient();
  const dodoProductId = getDodoProductIdForSlug(product.slug);
  const appOrigin = input.origin.replace(/\/+$/, "");
  const quantity = Math.min(20, Math.max(1, input.quantity ?? 1));
  const attributionMeta = input.attribution
    ? metaAttributionToMetadata(input.attribution)
    : {};

  const metadata: Record<string, string> = {
    store: "byepanda",
    flow: "store_digital",
    product_slug: product.slug,
    product_title: product.title.slice(0, 500),
    quantity: String(quantity),
    ...attributionMeta,
  };

  if (input.selections && Object.keys(input.selections).length > 0) {
    metadata.selections = JSON.stringify(input.selections).slice(0, 500);
  }

  const session = await client.checkoutSessions.create({
    product_cart: [{ product_id: dodoProductId, quantity }],
    metadata,
    return_url: `${appOrigin}/store/success`,
    cancel_url: `${appOrigin}${getStoreProductPath(product)}`,
    customization: getStoreCheckoutCustomization(product),
    ...STORE_US_CHECKOUT,
  });

  return {
    ...session,
    checkout_url: withOrderDetailsHidden(session.checkout_url),
  };
}

/** Dodo mobile ignores customization.show_order_details; URL param works. */
function withOrderDetailsHidden(checkoutUrl: string | null | undefined) {
  if (!checkoutUrl) return null;
  try {
    const url = new URL(checkoutUrl);
    if (
      url.protocol !== "https:" ||
      (url.hostname !== "dodopayments.com" &&
        !url.hostname.endsWith(".dodopayments.com"))
    ) {
      return null;
    }
    url.searchParams.set("showOrderDetails", "false");
    return url.toString();
  } catch {
    return null;
  }
}
