import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

function isLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === "localhost" || lower === "127.0.0.1" || lower === "::1" || lower === "[::1]";
}

function addHostVariants(origins: Set<string>, rawHost: string | undefined, protocol = "https:") {
  const host = rawHost?.trim().replace(/\/+$/, "");
  if (!host) return;
  try {
    const parsed = new URL(`${protocol}//${host}`);
    if (parsed.username || parsed.password) return;
    origins.add(parsed.origin.toLowerCase());
  } catch {
    // Ignore malformed host env values
  }
}

function getConfiguredAppOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall through to localhost fallback
    }
  }
  return "http://localhost:3000";
}

function getTrustedOrigins(): Set<string> {
  const origins = new Set<string>();
  const primary = getConfiguredAppOrigin();
  origins.add(primary.toLowerCase());

  try {
    const parsed = new URL(primary);
    const bareHost = parsed.hostname.replace(/^www\./i, "");
    const hostPort = parsed.port ? `:${parsed.port}` : "";
    origins.add(`${parsed.protocol}//${bareHost}${hostPort}`.toLowerCase());
    origins.add(`${parsed.protocol}//www.${bareHost}${hostPort}`.toLowerCase());
  } catch {
    // Ignore
  }

  addHostVariants(origins, process.env.VERCEL_URL, "https:");
  addHostVariants(origins, process.env.VERCEL_BRANCH_URL, "https:");
  addHostVariants(origins, process.env.VERCEL_PROJECT_PRODUCTION_URL, "https:");

  return origins;
}

/**
 * True when an origin matches the configured domain (apex or www), Vercel deploy URL,
 * or local loopback (matching port when requested locally). Never trusts arbitrary external hosts.
 */
export function isTrustedAppOrigin(candidateOrigin: string, request?: Request): boolean {
  const parsed = normalizeCandidateOrigin(candidateOrigin);
  if (!parsed) {
    return false;
  }

  const normalized = parsed.origin.toLowerCase();
  if (getTrustedOrigins().has(normalized)) {
    return true;
  }

  if (isLoopbackHost(parsed.hostname)) {
    if (!request) {
      return process.env.NODE_ENV !== "production";
    }
    const reqParsed = normalizeCandidateOrigin(request.url);
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    if (forwardedHost) {
      const fwdParsed = normalizeCandidateOrigin(`http://${forwardedHost}`);
      if (!fwdParsed || !isLoopbackHost(fwdParsed.hostname)) {
        return false;
      }
    }
    if (reqParsed && isLoopbackHost(reqParsed.hostname)) {
      return (reqParsed.port || "") === (parsed.port || "");
    }
  }

  return false;
}

function normalizeCandidateOrigin(candidate: string): URL | null {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Resolve the canonical same-app origin for server redirects & CAPI URLs.
 * Rejects spoofed X-Forwarded-Host / Host headers outside the trusted allowlist.
 */
export function getRequestOrigin(request: Request) {
  const fallbackOrigin = getConfiguredAppOrigin();
  const trustedOrigins = getTrustedOrigins();
  const requestParsed = normalizeCandidateOrigin(request.url);
  const requestIsLoopback = Boolean(requestParsed && isLoopbackHost(requestParsed.hostname));

  const rawForwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const rawForwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const proto = rawForwardedProto === "http" ? "http" : "https";

  if (rawForwardedHost) {
    const forwardedParsed = normalizeCandidateOrigin(`${proto}://${rawForwardedHost}`);
    if (forwardedParsed) {
      const normalized = forwardedParsed.origin.toLowerCase();
      if (trustedOrigins.has(normalized)) {
        return forwardedParsed.origin;
      }
      if (
        process.env.NODE_ENV !== "production" &&
        isLoopbackHost(forwardedParsed.hostname)
      ) {
        return forwardedParsed.origin;
      }
    }
    return fallbackOrigin;
  }

  const rawHostHeader = request.headers.get("host")?.trim();
  if (rawHostHeader && requestIsLoopback && requestParsed) {
    const hostParsed = normalizeCandidateOrigin(`${requestParsed.protocol}//${rawHostHeader}`);
    if (hostParsed && isLoopbackHost(hostParsed.hostname)) {
      return hostParsed.origin;
    }
  }

  if (requestParsed) {
    const normalized = requestParsed.origin.toLowerCase();
    if (trustedOrigins.has(normalized) || requestIsLoopback) {
      return requestParsed.origin;
    }
  }

  return fallbackOrigin;
}
