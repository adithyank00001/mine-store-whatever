import "server-only";

import { normalizeEmail } from "@/lib/billing/normalize-email";
import { serverEnv } from "@/lib/env.server";
import {
  metaAttributionFromMetadata,
  type MetaAttribution,
} from "@/lib/meta/attribution";
import {
  metaCustomerInfoFromDodo,
  type MetaCustomerInfo,
} from "@/lib/meta/user-data";
import {
  createDodoPaymentsClient,
  resolveStoreProductFromDodoPayment,
} from "@/lib/store/dodo-checkout";

export type StorePaymentVerification =
  | {
      ok: true;
      paymentId: string;
      email: string | null;
      customer: MetaCustomerInfo | null;
      attribution: MetaAttribution;
      value: number;
      currency: string;
      quantity: number;
      productTitle: string;
      productSlug: string;
      digitalProductsDelivered: boolean;
      driveDownloadUrl: string | null;
      paidAt: string | null;
    }
  | { ok: false; reason?: string; paymentId?: string | null };

function normalizeStatus(status: string | null | undefined) {
  return status?.trim().toLowerCase() ?? "";
}

const SAFE_DODO_ID_RE = /^[a-zA-Z0-9_-]{6,128}$/;

function parseSafeDodoId(raw: string | null | undefined): string {
  const trimmed = raw?.trim() ?? "";
  return SAFE_DODO_ID_RE.test(trimmed) ? trimmed : "";
}

function isPaymentFullyRefunded(payment: {
  refund_status?: string | null;
  total_amount?: number;
  refunds?: Array<{ status?: string | null; amount?: number | null }> | null;
}): boolean {
  if (normalizeStatus(payment.refund_status) === "full") {
    return true;
  }
  const totalAmount = Number(payment.total_amount);
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || !payment.refunds?.length) {
    return false;
  }
  const refundedCents = payment.refunds.reduce((sum, refund) => {
    if (normalizeStatus(refund.status) !== "succeeded") return sum;
    const amt = Number(refund.amount);
    return Number.isFinite(amt) && amt > 0 ? sum + amt : sum;
  }, 0);
  return refundedCents >= totalAmount;
}

function hasBlockingDispute(
  disputes: Array<{ dispute_status?: string | null }> | null | undefined,
): boolean {
  if (!disputes?.length) return false;
  return disputes.some((dispute) => {
    const status = normalizeStatus(dispute.dispute_status);
    return status !== "dispute_won" && status !== "dispute_cancelled";
  });
}

function readCustomerField(
  customer: unknown,
  field: "email" | "name" | "customer_id" | "phone_number",
): string | null {
  if (typeof customer !== "object" || !customer || !(field in customer)) {
    return null;
  }
  const value = (customer as Record<string, unknown>)[field];
  if (typeof value !== "string") return null;
  if (field === "email") {
    return normalizeEmail(value) || null;
  }
  const trimmed = value.trim();
  return trimmed || null;
}

function readBilling(billing: unknown) {
  if (!billing || typeof billing !== "object") return null;
  const record = billing as Record<string, unknown>;
  return {
    country: typeof record.country === "string" ? record.country : null,
    city: typeof record.city === "string" ? record.city : null,
    state: typeof record.state === "string" ? record.state : null,
    street: typeof record.street === "string" ? record.street : null,
    zipcode: typeof record.zipcode === "string" ? record.zipcode : null,
  };
}

function readOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

/**
 * Verify a Dodo payment belongs to a ByePanda store digital product and succeeded.
 * Supports resolving via paymentId directly or checkout sessionId.
 */
export async function verifyStoreDodoPayment(input: {
  paymentId?: string | null;
  sessionId?: string | null;
  status?: string | null;
}): Promise<StorePaymentVerification> {
  try {
    const rawPaymentId = input.paymentId?.trim() || "";
    const rawSessionId = input.sessionId?.trim() || "";
    let paymentId = rawPaymentId ? parseSafeDodoId(rawPaymentId) : "";
    const sessionId = rawSessionId ? parseSafeDodoId(rawSessionId) : "";

    if ((rawPaymentId && !paymentId) || (rawSessionId && !sessionId)) {
      return { ok: false, reason: "invalid_id" };
    }

    if (!paymentId && !sessionId) {
      return { ok: false, reason: "missing_payment_id" };
    }

    const client = createDodoPaymentsClient();

    if (!paymentId && sessionId) {
      const session = await client.checkoutSessions.retrieve(sessionId);
      const sessionPaymentId = parseSafeDodoId(session.payment_id);
      if (!sessionPaymentId) {
        const sessionStatus = normalizeStatus(session.payment_status);
        if (sessionStatus === "processing") {
          return { ok: false, reason: "processing" };
        }
        return { ok: false, reason: "missing_payment_id" };
      }
      paymentId = sessionPaymentId;
    }

    const payment = await client.payments.retrieve(paymentId);
    const paymentStatus = normalizeStatus(payment.status);

    if (paymentStatus === "processing") {
      return { ok: false, reason: "processing", paymentId };
    }

    if (paymentStatus !== "succeeded") {
      return { ok: false, reason: "not_succeeded", paymentId };
    }

    if (payment.is_update_payment_method) {
      return { ok: false, reason: "setup_payment", paymentId };
    }

    if (isPaymentFullyRefunded(payment)) {
      return { ok: false, reason: "refunded", paymentId };
    }

    if (hasBlockingDispute(payment.disputes)) {
      return { ok: false, reason: "disputed", paymentId };
    }

    const metadata =
      (payment.metadata as Record<string, unknown> | null | undefined) ?? {};
    const resolved = resolveStoreProductFromDodoPayment({
      productCart: payment.product_cart,
      metadata,
    });

    if (!resolved) {
      return { ok: false, reason: "wrong_product", paymentId };
    }

    const { product } = resolved;
    const matchedCartQty =
      payment.product_cart
        ?.filter((item) => item.product_id === resolved.dodoProductId)
        .reduce((sum, item) => sum + Math.max(1, item.quantity || 1), 0) || 1;

    // total_amount is in smallest currency unit (cents for USD).
    const totalAmount = Number(payment.total_amount);
    const currency = (
      payment.currency ||
      product.currency ||
      "USD"
    ).toUpperCase();
    const settlementCurrency = (payment.settlement_currency || "").toUpperCase();

    const allowZeroTest = serverEnv.allowZeroDollarTestOrder;

    if (
      !Number.isFinite(totalAmount) ||
      totalAmount < 0 ||
      (!allowZeroTest && totalAmount <= 0)
    ) {
      return { ok: false, reason: "invalid_amount", paymentId };
    }

    if (currency !== "USD" && settlementCurrency !== "USD") {
      return { ok: false, reason: "currency_mismatch", paymentId };
    }

    const expectedMinCents = Math.max(
      1,
      Math.round(product.price * matchedCartQty * 100) - 1,
    );
    if (
      !allowZeroTest &&
      !payment.discounts?.length &&
      currency === "USD" &&
      totalAmount < expectedMinCents
    ) {
      return { ok: false, reason: "amount_mismatch", paymentId };
    }

    const email = readCustomerField(payment.customer, "email");
    const phone = readCustomerField(payment.customer, "phone_number");
    const value = totalAmount / 100;

    return {
      ok: true,
      paymentId,
      email,
      customer: metaCustomerInfoFromDodo({
        email,
        phone,
        name: readCustomerField(payment.customer, "name"),
        cardHolderName: readOptionalString(payment.card_holder_name),
        billing: readBilling(payment.billing),
        dodoCustomerId: readCustomerField(payment.customer, "customer_id"),
      }),
      attribution: metaAttributionFromMetadata(metadata),
      value,
      currency,
      quantity: matchedCartQty,
      productTitle: product.title,
      productSlug: product.slug,
      digitalProductsDelivered: Boolean(payment.digital_products_delivered),
      driveDownloadUrl: product.driveDownloadUrl?.trim() || null,
      paidAt: readOptionalString(payment.created_at),
    };
  } catch (error) {
    const errSummary =
      error instanceof Error ? error.message.slice(0, 200) : "verify_failed";
    console.error("[store/verify-dodo-payment]", errSummary);
    return { ok: false, reason: "verify_failed" };
  }
}
