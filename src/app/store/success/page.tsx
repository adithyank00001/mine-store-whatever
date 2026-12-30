import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";

import { MetaPixelPurchase } from "@/components/meta-pixel-purchase";
import { serverEnv } from "@/lib/env.server";
import { sendPurchaseEventFromPageRequest } from "@/lib/meta/capi";
import {
  buildStorePurchaseCustomData,
  buildStorePurchaseCustomer,
} from "@/lib/meta/store-purchase-meta";
import { getStoreDownloadForSlug } from "@/lib/store/download";
import { storeProduct } from "@/lib/store/product-content";
import { sendStorePurchaseEmail } from "@/lib/store/send-purchase-email";
import { verifyStoreDodoPayment } from "@/lib/store/verify-dodo-payment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Confirmed | ByePanda",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

/** Success-page email is only a short backup; late revisits must not re-send (Resend idempotency ~24h). */
const SUCCESS_EMAIL_BACKUP_MAX_AGE_MS = 6 * 60 * 60 * 1000;
/** Success-page Meta Purchase only fires while the payment is fresh; revisits must not re-count sales. */
const SUCCESS_META_PURCHASE_MAX_AGE_MS = 30 * 60 * 1000;

type Props = {
  searchParams: Promise<{
    payment_id?: string;
    session_id?: string;
    checkout_session_id?: string;
    status?: string;
  }>;
};

function isPaidRecently(paidAt: string | null, maxAgeMs: number): boolean {
  if (!paidAt) return true;
  const paidAtMs = Date.parse(paidAt);
  if (!Number.isFinite(paidAtMs)) return true;
  return Date.now() - paidAtMs <= maxAgeMs;
}

export default async function StoreSuccessPage({ searchParams }: Props) {
  const params = await searchParams;
  const paymentIdParam = params.payment_id?.trim() ?? "";
  const sessionIdParam =
    params.session_id?.trim() || params.checkout_session_id?.trim() || "";
  const status = params.status?.trim() ?? "";

  const verification =
    paymentIdParam || sessionIdParam
      ? await verifyStoreDodoPayment({
          paymentId: paymentIdParam,
          sessionId: sessionIdParam,
          status: status || undefined,
        })
      : ({ ok: false, reason: "missing_payment_id" } as const);

  const isProcessing = !verification.ok && verification.reason === "processing";

  const requestHeaders = await headers();
  const origin = serverEnv.appUrl.replace(/\/+$/, "") || "http://localhost:3000";
  const paidRecently = verification.ok
    ? isPaidRecently(verification.paidAt, SUCCESS_EMAIL_BACKUP_MAX_AGE_MS)
    : false;
  const shouldTrackMetaPurchase = verification.ok
    ? isPaidRecently(verification.paidAt, SUCCESS_META_PURCHASE_MAX_AGE_MS)
    : false;

  if (verification.ok) {
    const customerName = verification.customer?.fullName ?? null;
    const customerPhone = verification.customer?.phone ?? null;
    const metaInput = {
      paymentId: verification.paymentId,
      orderId: verification.paymentId,
      email: verification.email,
      phone: customerPhone,
      fullName: customerName,
      country: verification.customer?.country ?? "us",
      city: verification.customer?.city ?? null,
      state: verification.customer?.state ?? null,
      zip: verification.customer?.zip ?? null,
      externalIds: verification.customer?.externalIds ?? null,
      productSlug: verification.productSlug,
      productTitle: verification.productTitle,
      value: verification.value,
      currency: verification.currency,
      quantity: verification.quantity,
    };

    await Promise.all([
      shouldTrackMetaPurchase
        ? sendPurchaseEventFromPageRequest({
            paymentId: verification.paymentId,
            email: verification.email,
            customer: buildStorePurchaseCustomer(metaInput),
            eventSourceUrl: `${origin}/store/success`,
            requestHeaders,
            attribution: verification.attribution,
            customData: buildStorePurchaseCustomData(metaInput),
          })
        : Promise.resolve(),
      // Backup only while purchase is fresh. Late revisits skip email
      // (Resend idempotency expires ~24h and was causing duplicate sends).
      paidRecently
        ? sendStorePurchaseEmail({
            toEmail: verification.email,
            paymentId: verification.paymentId,
            productSlug: verification.productSlug,
            customerName,
            productTitle: verification.productTitle,
            value: verification.value,
            currency: verification.currency,
          })
        : Promise.resolve(),
    ]);
  }

  const refreshQuery = new URLSearchParams();
  if (paymentIdParam) refreshQuery.set("payment_id", paymentIdParam);
  if (sessionIdParam) refreshQuery.set("session_id", sessionIdParam);
  if (status) refreshQuery.set("status", status);
  const refreshHref = refreshQuery.toString()
    ? `/store/success?${refreshQuery.toString()}`
    : "/store/success";

  return (
    <div className="store-root min-h-full">
      {isProcessing ? <meta httpEquiv="refresh" content="3" /> : null}

      {verification.ok && shouldTrackMetaPurchase ? (
        <MetaPixelPurchase
          eventId={verification.paymentId}
          value={verification.value}
          currency={verification.currency}
          contentName={verification.productTitle}
          contentIds={[verification.productSlug]}
          numItems={verification.quantity}
          orderId={verification.paymentId}
          email={verification.email}
          phone={verification.customer?.phone ?? null}
          fullName={verification.customer?.fullName ?? null}
          country={verification.customer?.country ?? "us"}
          city={verification.customer?.city ?? null}
          state={verification.customer?.state ?? null}
          zip={verification.customer?.zip ?? null}
        />
      ) : null}

      <main className="store-shell flex min-h-[70vh] items-center py-16">
        <div className="mx-auto w-full max-w-xl rounded-[1.5rem] border border-[var(--store-line)] bg-white p-8 shadow-[var(--store-shadow)] sm:p-10">
          {verification.ok ? (
            <>
              <p className="store-eyebrow">Payment successful</p>
              <h1 className="store-title text-[2rem]">You can download now</h1>
              <p className="mt-3 text-[var(--store-muted)]">
                Thanks for buying <strong>{verification.productTitle}</strong>.
                Your payment is confirmed. Download the PDF package below.
              </p>

              {verification.email && paidRecently ? (
                <p className="mt-3 text-sm text-[var(--store-muted)]">
                  We also emailed the PDF to{" "}
                  <strong>{verification.email}</strong>. Check your inbox (and
                  spam folder).
                </p>
              ) : null}

              <div className="mt-8 space-y-3">
                <a
                  className="store-btn-primary"
                  href={`/api/store/download?payment_id=${encodeURIComponent(verification.paymentId)}`}
                  download
                >
                  Download PDF package
                </a>
                {verification.driveDownloadUrl ? (
                  <a
                    className="store-btn-secondary inline-flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold"
                    href={verification.driveDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Google Drive Backup
                  </a>
                ) : null}
              </div>

              <p className="mt-6 text-xs text-[var(--store-muted)]">
                File: {getStoreDownloadForSlug(verification.productSlug)?.fileName}
                <br />
                Payment ID: {verification.paymentId}
              </p>
            </>
          ) : isProcessing ? (
            <>
              <p className="store-eyebrow">Confirming payment</p>
              <h1 className="store-title text-[2rem]">
                Finalizing your download…
              </h1>
              <p className="mt-3 text-[var(--store-muted)]">
                Your payment is currently processing. This page refreshes
                automatically every few seconds to unlock your download.
              </p>
              <div className="mt-8">
                <a href={refreshHref} className="store-btn-primary">
                  Check payment status
                </a>
              </div>
            </>
          ) : (
            <>
              <p className="store-eyebrow">Download locked</p>
              <h1 className="store-title text-[2rem]">Payment not found</h1>
              <p className="mt-3 text-[var(--store-muted)]">
                We could not confirm a paid order for this link. Complete
                checkout on the product page, or open the success link from your
                payment receipt email.
              </p>
              <div className="mt-8">
                <Link href="/store/product" className="store-btn-primary">
                  Go to {storeProduct.title}
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
