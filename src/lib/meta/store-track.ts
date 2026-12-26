import { trackPixelAndCapi } from "@/lib/meta/browser-track";
import { setPixelUserData } from "@/lib/fbpixel";
import { normalizeStoreEmail } from "@/lib/store/email";

const STORE_PRODUCT_ID = "kids-bundle";
const STORE_PRODUCT_NAME = "15,000+ Printable Kids Learning Bundle";

function storeContentPayload(input: {
  value: number;
  currency?: string;
  quantity?: number;
  contentName?: string;
  contentIds?: string[];
}) {
  const quantity = input.quantity ?? 1;
  const contentIds = input.contentIds ?? [STORE_PRODUCT_ID];
  const contentName = input.contentName ?? STORE_PRODUCT_NAME;
  const currency = (input.currency ?? "USD").toUpperCase();
  const itemPrice = quantity > 0 ? input.value / quantity : input.value;

  const isKids = contentIds.some((id) => id === "kids-bundle");
  const contentCategory = isKids ? "kids_learning_bundle" : "digital_content";

  return {
    value: input.value,
    currency,
    num_items: quantity,
    content_name: contentName,
    content_ids: contentIds,
    content_type: "product",
    content_category: contentCategory,
    contents: contentIds.map((id) => ({
      id,
      quantity,
      item_price: itemPrice,
    })),
  };
}

/**
 * Product page viewed — Pixel + CAPI ViewContent (same event_id).
 * Fires once when a product page loads.
 */
export function trackStoreViewContent(input?: {
  value?: number;
  currency?: string;
  contentName?: string;
  contentIds?: string[];
}): void {
  const value = input?.value ?? 9.99;
  const currency = (input?.currency ?? "USD").toUpperCase();
  const payload = storeContentPayload({
    value,
    currency,
    quantity: 1,
    contentName: input?.contentName,
    contentIds: input?.contentIds,
  });
  trackPixelAndCapi("ViewContent", payload);
}

/**
 * InitiateCheckout — fire when buyer clicks buy CTA.
 * Sends product + money + cookies/IP via Pixel + CAPI.
 * Email/billing come later from Dodo Payments on Purchase (stronger match).
 */
export function trackStoreInitiateCheckout(input: {
  value: number;
  currency?: string;
  quantity?: number;
  contentName?: string;
  contentIds?: string[];
  /** Optional — only if already known before Dodo checkout. */
  email?: string | null;
}): void {
  const email = input.email ? normalizeStoreEmail(input.email) : "";
  if (email) {
    setPixelUserData({ em: email, country: "us" });
  }

  const payload = storeContentPayload({
    value: input.value,
    currency: (input.currency ?? "USD").toUpperCase(),
    quantity: input.quantity,
    contentName: input.contentName,
    contentIds: input.contentIds,
  });

  trackPixelAndCapi(
    "InitiateCheckout",
    payload,
    undefined,
    email ? { email } : undefined,
  );
}

/**
 * Advanced Matching only (no new event) when email becomes known later.
 */
export function attachStoreCheckoutEmail(emailRaw: string): void {
  const email = normalizeStoreEmail(emailRaw);
  if (!email) return;
  setPixelUserData({ em: email, country: "us" });
}

/** Shop homepage “view product” intent (soft signal before product PageView). */
export function trackStoreHomeProductClick(input?: {
  value?: number;
  currency?: string;
  contentName?: string;
  contentIds?: string[];
}): void {
  trackPixelAndCapi("ViewContent", {
    ...storeContentPayload({
      value: input?.value ?? 9.99,
      currency: input?.currency ?? "USD",
      quantity: 1,
      contentName: input?.contentName,
      contentIds: input?.contentIds,
    }),
    content_category: "shop_home_cta",
  });
}
