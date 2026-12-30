import { Webhooks } from "@dodopayments/nextjs";
import { after, NextResponse, type NextRequest } from "next/server";

import { serverEnv } from "@/lib/env.server";
import { trackStorePurchaseFromPayment } from "@/lib/meta/capi";
import {
  getConfiguredDodoStoreProductIds,
  resolveStoreProductFromDodoPayment,
} from "@/lib/store/dodo-checkout";
import { sendStorePurchaseEmail } from "@/lib/store/send-purchase-email";

export const runtime = "nodejs";

type WebhookHandler = (request: NextRequest) => Promise<NextResponse>;

let webhookHandler: WebhookHandler | null = null;
let cachedWebhookKey: string | null = null;

function getWebhookHandler() {
  const webhookKey = serverEnv.dodoPaymentsWebhookKey;
  if (!webhookKey) {
    throw new Error("DODO_PAYMENTS_WEBHOOK_KEY is not configured.");
  }

  if (webhookHandler && cachedWebhookKey === webhookKey) {
    return webhookHandler;
  }

  cachedWebhookKey = webhookKey;
  webhookHandler = Webhooks({
    webhookKey,
    onPaymentSucceeded: async (payload) => {
      if (payload.data.payload_type !== "Payment") {
        return;
      }

      const data = payload.data as typeof payload.data & {
        total_amount?: number;
        currency?: string;
        created_at?: Date | string;
        is_update_payment_method?: boolean;
        refund_status?: string | null;
      };

      if (data.is_update_payment_method || data.refund_status === "full") {
        return;
      }

      const metadata =
        (data.metadata as Record<string, unknown> | undefined) ?? {};
      const productCart = data.product_cart ?? undefined;

      const resolved = resolveStoreProductFromDodoPayment({
        productCart,
        metadata,
      });

      if (!resolved) {
        return;
      }

      const { product } = resolved;
      const quantity =
        productCart
          ?.filter((item) => item.product_id === resolved.dodoProductId)
          .reduce((sum, item) => sum + Math.max(1, item.quantity || 1), 0) || 1;
      const totalAmount = Number(data.total_amount);
      const allowZeroTest = serverEnv.allowZeroDollarTestOrder;
      if (
        !Number.isFinite(totalAmount) ||
        totalAmount < 0 ||
        (!allowZeroTest && totalAmount <= 0)
      ) {
        return;
      }
      const value = totalAmount / 100;
      const currency = (
        data.currency ||
        product.currency ||
        "USD"
      ).toUpperCase();

      const createdAtMs = data.created_at
        ? new Date(data.created_at).getTime()
        : Number.NaN;
      const eventTimeSeconds = Number.isFinite(createdAtMs)
        ? Math.floor(createdAtMs / 1000)
        : undefined;

      const expectedProductIds = Array.from(
        getConfiguredDodoStoreProductIds().keys(),
      );

      after(async () => {
        await Promise.all([
          trackStorePurchaseFromPayment({
            paymentId: data.payment_id,
            email: data.customer.email,
            phone: data.customer.phone_number ?? null,
            name: data.customer.name,
            cardHolderName:
              typeof data.card_holder_name === "string"
                ? data.card_holder_name
                : null,
            dodoCustomerId: data.customer.customer_id,
            billing: data.billing,
            metadata,
            productCart,
            expectedProductIds,
            productSlug: product.slug,
            value,
            currency,
            contentName: product.title,
            contentIds: [product.contentId],
            numItems: quantity,
            eventTimeSeconds,
          }),
          sendStorePurchaseEmail({
            toEmail: data.customer.email,
            paymentId: data.payment_id,
            productSlug: product.slug,
            customerName: data.customer.name,
            productTitle: product.title,
            value,
            currency,
          }),
        ]);
      });
    },
  });

  return webhookHandler;
}

const MAX_WEBHOOK_BYTES = 262_144;

export async function POST(request: NextRequest) {
  if (!serverEnv.dodoPaymentsWebhookKey) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "WEBHOOK_NOT_CONFIGURED",
          message: "Webhook endpoint is not configured.",
        },
      },
      { status: 503 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      { ok: false, error: { code: "PAYLOAD_TOO_LARGE", message: "Payload too large." } },
      { status: 413 },
    );
  }

  try {
    return await getWebhookHandler()(request);
  } catch (error) {
    console.error("[webhooks/dodo]", error);

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "WEBHOOK_ERROR",
          message: "Webhook handler failed.",
        },
      },
      { status: 500 },
    );
  }
}
