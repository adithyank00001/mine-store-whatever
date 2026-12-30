import "server-only";

function readOptionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/**
 * Server-only environment values for the Ecommerce Store. Never import this file from client components.
 */
export const serverEnv = {
  supabaseUrl: readOptionalEnv("SUPABASE_URL"),
  supabaseServiceRoleKey: readOptionalEnv("SUPABASE_SERVICE_ROLE_KEY"),
  appUrl: readOptionalEnv("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",
  dodoPaymentsApiKey: readOptionalEnv("DODO_PAYMENTS_API_KEY"),
  dodoPaymentsWebhookKey: readOptionalEnv("DODO_PAYMENTS_WEBHOOK_KEY"),
  dodoPaymentsEnvironment:
    readOptionalEnv("DODO_PAYMENTS_ENVIRONMENT") ?? "test_mode",
  /** One-time digital store product (Kids Learning Bundle — USD). */
  dodoStoreProductId: readOptionalEnv("DODO_STORE_PRODUCT_ID"),
  /** One-time digital store product (1M Reels Bundle — USD). */
  dodoReelsProductId: readOptionalEnv("DODO_REELS_PRODUCT_ID"),
  dodoPaymentsReturnUrl: readOptionalEnv("DODO_PAYMENTS_RETURN_URL"),
  /** Temporary opt-in flag ONLY for $0 Dodo discount tests (never keep enabled in production). */
  allowZeroDollarTestOrder:
    readOptionalEnv("ALLOW_ZERO_DOLLAR_TEST_ORDER") === "true",
  /** Optional Google Drive URL shown on /store/success as backup download. */
  storeDriveDownloadUrl: readOptionalEnv("STORE_DRIVE_DOWNLOAD_URL"),
  metaCapiAccessToken: readOptionalEnv("META_CAPI_ACCESS_TOKEN"),
  metaCapiTestEventCode: readOptionalEnv("META_CAPI_TEST_EVENT_CODE"),
  resendApiKey: readOptionalEnv("RESEND_API_KEY"),
  resendFromEmail:
    readOptionalEnv("RESEND_FROM_EMAIL") ??
    "ByePanda <notification@byepanda.com>",
  contactInboxEmail:
    readOptionalEnv("CONTACT_INBOX_EMAIL") ?? "byepanda.store@gmail.com",
} as const;

