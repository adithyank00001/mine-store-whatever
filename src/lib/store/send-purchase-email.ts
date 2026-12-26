import "server-only";

import { readFile } from "fs/promises";

import { sendResendEmail } from "@/lib/email/resend";
import { serverEnv } from "@/lib/env.server";
import {
  getStoreDownloadForSlug,
  type ResolvedStoreDownload,
} from "@/lib/store/download";
import {
  getStoreProductForPurchaseSlug,
  isByePandaProductSlug,
  storeProduct,
} from "@/lib/store/products";

export type SendStorePurchaseEmailInput = {
  toEmail: string | null | undefined;
  paymentId: string;
  /** Purchase product slug. Missing = live ads product. */
  productSlug?: string | null;
  customerName?: string | null;
  productTitle?: string;
  value?: number;
  currency?: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMoney(value: number | undefined, currency: string | undefined) {
  const amount = Number.isFinite(value) ? Number(value) : storeProduct.price;
  const code = (currency || "USD").toUpperCase();
  const locale = code === "INR" ? "en-IN" : "en-US";
  const hasDecimals = !Number.isInteger(amount);
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount}`;
  }
}

async function loadPdfAttachment(download: ResolvedStoreDownload | null): Promise<{
  filename: string;
  content: string;
  content_type: string;
} | null> {
  if (!download) {
    return null;
  }
  try {
    const bytes = await readFile(download.absolutePath);
    return {
      filename: download.fileName,
      content: bytes.toString("base64"),
      content_type: download.contentType,
    };
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        route: "store/purchase-email",
        message:
          error instanceof Error
            ? `PDF attach failed: ${error.message}`
            : "PDF attach failed",
        timestamp: new Date().toISOString(),
      }),
    );
    return null;
  }
}

/**
 * Email the buyer their PDF after a paid store order.
 * Optional Google Drive link only if the product sets `driveDownloadUrl`.
 * Safe to call twice (webhook + success page) — Resend Idempotency-Key dedupes.
 * Never throws.
 */
export async function sendStorePurchaseEmail(
  input: SendStorePurchaseEmailInput,
): Promise<void> {
  const paymentId = input.paymentId.trim();
  const toEmail = input.toEmail?.trim() ?? "";
  if (!paymentId) {
    console.error(
      JSON.stringify({
        level: "warn",
        route: "store/purchase-email",
        message: "Purchase email skipped — missing paymentId",
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }
  if (!toEmail.includes("@")) {
    console.error(
      JSON.stringify({
        level: "warn",
        route: "store/purchase-email",
        message: "Purchase email skipped — buyer email missing",
        paymentId,
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }

  // Manually check that the product exists in ByePanda store before sending email
  if (!isByePandaProductSlug(input.productSlug)) {
    console.info(
      JSON.stringify({
        level: "info",
        route: "store/purchase-email",
        message: `Purchase email skipped — product "${input.productSlug}" does not belong to ByePanda store`,
        paymentId,
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }

  const product = getStoreProductForPurchaseSlug(input.productSlug);
  if (!product) {
    console.warn(
      JSON.stringify({
        level: "warn",
        route: "store/purchase-email",
        message: `Purchase email skipped — could not find product config for slug "${input.productSlug}" in ByePanda store`,
        paymentId,
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }

    // Use per-product driveDownloadUrl if configured. No env fallback.
    const driveUrl = product.driveDownloadUrl?.trim() || "";
  const productTitle =
    input.productTitle?.trim() || product.title;
  const priceLabel = formatMoney(input.value, input.currency);
  const firstName =
    input.customerName?.trim().split(/\s+/)[0] ||
    toEmail.split("@")[0] ||
    "there";

  const isKidsBundle = input.productSlug === "kids-bundle";

  const textLines = isKidsBundle
    ? [
        `Hi ${firstName},`,
        "",
        `Thank you very much for your purchase of ${productTitle}!`,
        "",
        `Amount: ${priceLabel}`,
        `Payment ID: ${paymentId}`,
        "",
        "Your 15,000+ printable kids worksheets & activities bundle PDF is attached to this email.",
        "",
        "Simply open the attached PDF and click any category to download your files:",
        "• Alphabet, Numbers, Math, Tracing & Handwriting",
        "• Coloring Books, Mazes, Dot-to-Dot & Matching Games",
        "• Phonics, Sight Words, Vocabulary & Spelling",
        "• Daily Brain Puzzles, Science, Shapes & Flashcards",
      ]
    : [
        `Hi ${firstName},`,
        "",
        `Thank you very much for your purchase of ${productTitle}!`,
        "",
        `Amount: ${priceLabel}`,
        `Payment ID: ${paymentId}`,
        "",
        "Your download package PDF is attached to this email.",
        "",
        "Simply open the attached PDF to access your instant downloads and all included resources.",
      ];

  if (driveUrl) {
    textLines.push(
      "",
      "You can also open it anytime from Google Drive:",
      driveUrl,
    );
  }

  textLines.push(
    "",
    `Need help or have questions? Reply to this email or contact ${serverEnv.contactInboxEmail}`,
    "",
    "— ByePanda",
  );

  const driveButtonHtml = driveUrl
    ? `
  <p>
    <a href="${escapeHtml(driveUrl)}" style="display:inline-block;padding:12px 20px;background:#e85d04;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">
      Open Google Drive download
    </a>
  </p>
  <p style="font-size:13px;color:#666;">If the button does not work, copy this link:<br/>${escapeHtml(driveUrl)}</p>`
    : "";

  const bundleDescriptionHtml = isKidsBundle
    ? `  <p>Your 15,000+ printable kids worksheets &amp; activities bundle PDF is <strong>attached to this email</strong>.</p>
  <p style="color:#4b5563;font-size:14px;line-height:1.6;">
    Open the attached PDF and click on any activity to download your high-resolution files (Alphabet, Numbers, Coloring, Phonics, Daily Puzzles, Tracing &amp; more).
  </p>`
    : `  <p>Your package PDF for <strong>${escapeHtml(productTitle)}</strong> is <strong>attached to this email</strong>.</p>
  <p style="color:#4b5563;font-size:14px;line-height:1.6;">
    Open the attached PDF to access your instant downloads and all included resources.
  </p>`;

  const html = `
<!DOCTYPE html>
<html>
<body style="font-family:Arial,Helvetica,sans-serif;line-height:1.5;color:#1a1a1a;max-width:560px;margin:0 auto;padding:24px;">
  <p>Hi ${escapeHtml(firstName)},</p>
  <p>Thank you very much for your purchase of <strong>${escapeHtml(productTitle)}</strong>!</p>
  <p style="margin:16px 0;padding:12px 16px;background:#fef3c7;border:1px solid #fde68a;border-radius:8px;">
    <strong>Amount:</strong> ${escapeHtml(priceLabel)}<br/>
    <strong>Payment ID:</strong> ${escapeHtml(paymentId)}
  </p>
${bundleDescriptionHtml}
  ${driveButtonHtml}
  <p style="font-size:13px;color:#6b7280;margin-top:24px;border-top:1px solid #e5e7eb;padding-top:16px;">
    Need help or have any questions? Reply directly to this email or write to <a href="mailto:${escapeHtml(serverEnv.contactInboxEmail)}" style="color:#d97706;font-weight:600;">${escapeHtml(serverEnv.contactInboxEmail)}</a>
  </p>
  <p style="margin-top:16px;">Happy Learning!<br/>— <strong>ByePanda Team</strong></p>
</body>
</html>`.trim();

  const attachment = await loadPdfAttachment(
    getStoreDownloadForSlug(input.productSlug),
  );
  const toDomain = toEmail.includes("@") ? toEmail.split("@")[1] : "unknown";


  const subject = isKidsBundle
    ? `Your Kids Learning Bundle is ready! — ${productTitle}`
    : `Your download package is ready! — ${productTitle}`;

  const result = await sendResendEmail({
    to: toEmail,
    subject,
    text: textLines.join("\n"),
    html,
    replyTo: serverEnv.contactInboxEmail,
    idempotencyKey: `byepanda-purchase-email-${paymentId}`,
    attachments: attachment ? [attachment] : undefined,
  });

  if (result.ok && result.skipped) {
    console.error(
      JSON.stringify({
        level: "warn",
        route: "store/purchase-email",
        message: `Purchase email skipped — ${result.reason}`,
        paymentId,
        toDomain,
        hasAttachment: Boolean(attachment),
        hasDriveLink: Boolean(driveUrl),
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }

  if (!result.ok) {
    console.error(
      JSON.stringify({
        level: "error",
        route: "store/purchase-email",
        message: `Purchase email failed: ${result.error}`,
        status: result.status ?? null,
        paymentId,
        toDomain,
        hasAttachment: Boolean(attachment),
        hasDriveLink: Boolean(driveUrl),
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }

  console.info(
    JSON.stringify({
      level: "info",
      route: "store/purchase-email",
      message: "Purchase email sent",
      paymentId,
      toDomain,
      resendId: result.id,
      hasAttachment: Boolean(attachment),
      hasDriveLink: Boolean(driveUrl),
      timestamp: new Date().toISOString(),
    }),
  );
}
