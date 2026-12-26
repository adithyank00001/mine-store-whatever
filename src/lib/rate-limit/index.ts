import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { ApiValidationError } from "@/lib/validation/errors";

let loggedMissingRedisInProduction = false;

function isRateLimitBypassed() {
  if (process.env.NODE_ENV === "production") {
    return false;
  }

  return process.env.SMOKE_TEST_BYPASS_RATE_LIMIT === "true";
}

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    if (
      process.env.NODE_ENV === "production" &&
      !loggedMissingRedisInProduction
    ) {
      loggedMissingRedisInProduction = true;
      console.error(
        "[rate-limit] UPSTASH_REDIS_REST_URL/TOKEN missing in production. Rate limits are disabled.",
      );
    }

    return null;
  }

  return new Redis({ url, token });
}

function createLimiter(tokens: number, window: `${number} m` | `${number} d`) {
  const redis = getRedis();

  if (!redis) {
    return null;
  }

  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(tokens, window),
    prefix: "kids-ecom-store",
  });
}

const metaEventsIpLimiter = createLimiter(60, "1 m");
const storeCheckoutIpLimiter = createLimiter(20, "1 m");
const storeDownloadIpLimiter = createLimiter(30, "1 m");

const memoryWindows = new Map<string, { count: number; resetAt: number }>();
const MEMORY_WINDOW_MAX_KEYS = 2000;

function assertMemoryFallbackLimit(key: string, maxRequests: number, windowMs: number) {
  const now = Date.now();
  const existing = memoryWindows.get(key);

  if (!existing || existing.resetAt <= now) {
    if (memoryWindows.size >= MEMORY_WINDOW_MAX_KEYS) {
      const firstKey = memoryWindows.keys().next().value;
      if (firstKey) memoryWindows.delete(firstKey);
    }
    memoryWindows.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= maxRequests) {
    throw new ApiValidationError(
      "RATE_LIMITED",
      "Too many requests. Please wait a moment and try again.",
      429,
    );
  }

  existing.count += 1;
}

export function getClientIp(request: Request) {
  const candidates = [
    request.headers.get("cf-connecting-ip"),
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0],
    request.headers.get("x-real-ip"),
    request.headers.get("x-forwarded-for")?.split(",")[0],
  ];

  for (const raw of candidates) {
    const clean = raw?.trim().slice(0, 64);
    if (clean && /^[a-fA-F0-9:.]+$/.test(clean)) {
      return clean;
    }
  }

  return "unknown";
}

async function assertLimitFailOpen(
  limiter: Ratelimit | null,
  key: string,
  fallbackMax = 30,
  fallbackWindowMs = 60_000,
) {
  if (isRateLimitBypassed()) {
    return;
  }

  if (!limiter) {
    assertMemoryFallbackLimit(key, fallbackMax, fallbackWindowMs);
    return;
  }

  try {
    const result = await limiter.limit(key);

    if (!result.success) {
      throw new ApiValidationError(
        "RATE_LIMITED",
        "Too many requests. Please wait a moment and try again.",
        429,
      );
    }
  } catch (error) {
    if (error instanceof ApiValidationError) {
      throw error;
    }

    console.error("[rate-limit] Limiter failed open:", error);
  }
}

export async function assertMetaEventsRateLimits(request: Request) {
  const ip = getClientIp(request);
  await assertLimitFailOpen(metaEventsIpLimiter, `meta:events:ip:${ip}`, 60, 60_000);
}

export async function assertStoreCheckoutRateLimits(request: Request) {
  const ip = getClientIp(request);
  await assertLimitFailOpen(storeCheckoutIpLimiter, `store:checkout:ip:${ip}`, 20, 60_000);
}

export async function assertStoreDownloadRateLimits(request: Request) {
  const ip = getClientIp(request);
  await assertLimitFailOpen(storeDownloadIpLimiter, `store:download:ip:${ip}`, 30, 60_000);
}

