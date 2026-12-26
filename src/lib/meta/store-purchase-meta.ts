import type { MetaCustomerInfo } from "@/lib/meta/user-data";

type StorePurchaseMetaInput = {
  paymentId: string;
  orderId?: string | null;
  email?: string | null;
  phone?: string | null;
  fullName?: string | null;
  country?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  externalIds?: string[] | null;
  productSlug: string;
  productTitle: string;
  value: number;
  currency: string;
  quantity: number;
};

/**
 * Max useful Meta customer match fields from Dodo Payments & checkout data.
 */
export function buildStorePurchaseCustomer(
  input: StorePurchaseMetaInput,
): MetaCustomerInfo {
  const externalIds = Array.from(
    new Set(
      [input.paymentId, input.orderId, ...(input.externalIds ?? [])]
        .map((id) => (typeof id === "string" ? id.trim() : ""))
        .filter(Boolean),
    ),
  );

  return {
    email: input.email ?? null,
    phone: input.phone ?? null,
    fullName: input.fullName?.trim() || null,
    country: input.country?.trim() || "us",
    ...(input.city?.trim() ? { city: input.city.trim() } : {}),
    ...(input.state?.trim() ? { state: input.state.trim() } : {}),
    ...(input.zip?.trim() ? { zip: input.zip.trim() } : {}),
    ...(externalIds.length > 0 ? { externalIds } : {}),
  };
}

/**
 * Rich Purchase custom_data for Pixel/CAPI (product + money + line items).
 */
export function buildStorePurchaseCustomData(input: StorePurchaseMetaInput) {
  const quantity = Math.max(1, input.quantity || 1);
  const value = input.value;
  const itemPrice = quantity > 0 ? value / quantity : value;
  const currency = (input.currency || "USD").toUpperCase();
  const orderId = input.orderId?.trim() || input.paymentId;

  const isKids = input.productSlug === "kids-bundle";
  const contentCategory = isKids ? "kids_learning_bundle" : "digital_content";

  return {
    value,
    currency,
    order_id: orderId,
    content_ids: [input.productSlug],
    content_name: input.productTitle,
    content_type: "product",
    content_category: contentCategory,
    num_items: quantity,
    contents: [
      {
        id: input.productSlug,
        quantity,
        item_price: itemPrice,
      },
    ],
  };
}
