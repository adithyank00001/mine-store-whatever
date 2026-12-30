import { NextResponse } from "next/server";

import { getMetaAttributionFromRequest } from "@/lib/meta/attribution";
import { isValidFbc, isValidFbp } from "@/lib/meta/fbc";
import { isValidMetaVisitorId } from "@/lib/meta/visitor-id";
import { assertStoreCheckoutRateLimits } from "@/lib/rate-limit";
import {
  createStoreDodoCheckoutSession,
  getConfiguredDodoStoreProductIds,
  getDodoEnvironment,
} from "@/lib/store/dodo-checkout";
import { serverEnv } from "@/lib/env.server";
import { getRequestOrigin, isTrustedAppOrigin } from "@/lib/utils";
import { ApiValidationError } from "@/lib/validation/errors";

export const runtime = "nodejs";

type Body = {
  slug?: string;
  quantity?: number;
  selections?: Record<string, string>;
  eventSourceUrl?: string;
  fbp?: string;
  fbc?: string;
  visitorId?: string;
};

const SLUG_RE = /^[a-z0-9-]{1,64}$/i;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeSelections(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const clean: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 10) break;
    const key = k.trim();
    if (!key || key.length > 64 || FORBIDDEN_KEYS.has(key)) continue;
    if (typeof v !== "string") continue;
    clean[key] = v.trim().slice(0, 100);
    count += 1;
  }
  return count > 0 ? clean : undefined;
}

function resolveSameOriginEventUrl(
  raw: unknown,
  origin: string,
  request: Request,
): string {
  const baseOrigin = origin.replace(/\/+$/, "");
  const fallback = `${baseOrigin}/store/product`;
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  try {
    if (trimmed.startsWith("/")) {
      if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
        return fallback;
      }
      return `${baseOrigin}${trimmed}`;
    }
    const parsed = new URL(trimmed);
    const allowed = new URL(baseOrigin);
    return parsed.origin === allowed.origin ||
      isTrustedAppOrigin(parsed.origin, request)
      ? parsed.toString()
      : fallback;
  } catch {
    return fallback;
  }
}

export async function POST(request: Request) {
  try {
    await assertStoreCheckoutRateLimits(request);

    let body: Body = {};
    try {
      body = (await request.json()) as Body;
    } catch {
      // empty body ok — defaults to live ads product, qty 1
    }

    const rawSlug = typeof body.slug === "string" ? body.slug.trim() : undefined;
    if (rawSlug && !SLUG_RE.test(rawSlug)) {
      throw new ApiValidationError("UNKNOWN_PRODUCT", "Unknown product.", 400);
    }

    const quantity =
      typeof body.quantity === "number" && Number.isFinite(body.quantity)
        ? Math.min(20, Math.max(1, Math.floor(body.quantity)))
        : 1;

    const selections = sanitizeSelections(body.selections);
    const origin = getRequestOrigin(request);
    const eventSourceUrl = resolveSameOriginEventUrl(
      body.eventSourceUrl,
      origin,
      request,
    );

    const fromRequest = getMetaAttributionFromRequest(request, {
      eventSourceUrl,
    });
    const clientFbp =
      typeof body.fbp === "string" && isValidFbp(body.fbp.trim())
        ? body.fbp.trim()
        : undefined;
    const clientFbc =
      typeof body.fbc === "string" && isValidFbc(body.fbc.trim())
        ? body.fbc.trim()
        : undefined;
    const clientVisitorId =
      typeof body.visitorId === "string" &&
      isValidMetaVisitorId(body.visitorId.trim())
        ? body.visitorId.trim()
        : undefined;

    const attribution = {
      fbp: clientFbp ?? fromRequest.fbp,
      fbc: clientFbc ?? fromRequest.fbc,
      clientIp: fromRequest.clientIp,
      userAgent: fromRequest.userAgent,
      visitorId: clientVisitorId ?? fromRequest.visitorId,
    };

    const session = await createStoreDodoCheckoutSession({
      origin,
      slug: rawSlug,
      quantity,
      selections,
      attribution,
    });

    if (!session.checkout_url) {
      return NextResponse.json(
        { ok: false, error: { message: "Could not start checkout. Please try again." } },
        { status: 502 },
      );
    }

    return NextResponse.json({
      ok: true,
      checkoutUrl: session.checkout_url,
      sessionId: session.session_id,
    });
  } catch (error) {
    console.error("[store/dodo/checkout]", error);
    if (error instanceof ApiValidationError) {
      return NextResponse.json(
        { ok: false, error: { message: error.message } },
        { status: error.status },
      );
    }

    return NextResponse.json(
      { ok: false, error: { message: "Could not start checkout. Please try again." } },
      { status: 500 },
    );
  }
}

/** Warm / health for store checkout */
export async function GET() {
  const configuredProducts = getConfiguredDodoStoreProductIds();
  const configured =
    Boolean(serverEnv.dodoPaymentsApiKey) && configuredProducts.size > 0;

  if (!configured) {
    return NextResponse.json(
      {
        ok: false,
        provider: "dodo",
        mode: "store",
        error: { message: "Dodo Payments is not configured." },
      },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    provider: "dodo",
    mode: "store",
    environment: getDodoEnvironment(),
  });
}
