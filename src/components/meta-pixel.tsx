"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

import { FB_PIXEL_ID } from "@/lib/fbpixel";
import { forwardCapiEvent, trackPageView } from "@/lib/meta/browser-track";
import { ensureBrowserFbcCookie } from "@/lib/meta/fbc";
import {
  getMetaPageContentName,
  getMetaPageViewKey,
  isPublicMetaPagePath,
} from "@/lib/meta/public-pages";

declare global {
  interface Window {
    __LEADCX_META__?: {
      initialPageViewPath?: string;
      initialPageViewKey?: string;
      initialPageViewEventId?: string;
      pixelBootstrapped?: boolean;
      pixelPageViewQueued?: boolean;
      capiPageViewSent?: boolean;
      fbeventsReady?: boolean;
    };
  }
}

const FBEVENTS_READY_EVENT = "leady:fbevents-ready";

function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;
}

function getBrowserRawPageKey(pathname: string): string {
  const clean = normalizePathname(pathname);
  if (typeof window === "undefined") {
    return clean;
  }
  const rawSearch = window.location.search || "";
  const query = rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch;
  return query ? `${clean}?${query}` : clean;
}

function dispatchOnceWithFbpWait(fn: () => void): () => void {
  const boot = window.__LEADCX_META__;
  const hasFbpCookie = document.cookie
    .split(";")
    .some((part) => part.trim().startsWith("_fbp="));

  if (hasFbpCookie || boot?.fbeventsReady) {
    fn();
    return () => {};
  }

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timerId);
    window.removeEventListener(FBEVENTS_READY_EVENT, finish);
    window.removeEventListener("pagehide", finish);
    fn();
  };

  window.addEventListener(FBEVENTS_READY_EVENT, finish, { once: true });
  window.addEventListener("pagehide", finish, { once: true });
  const timerId = window.setTimeout(finish, 500);

  return finish;
}

/**
 * SPA / client navigations + deferred CAPI for the first landing PageView.
 * Head bootstrap queues Pixel PageView early (no Facebook network yet).
 * This component loads fbevents.js after the page is usable, then mirrors CAPI.
 */
function PixelTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isPublicMetaPagePath(pathname)) {
      return;
    }
    // Meta's fbevents.js may re-encode _fbc when fbclid contains "%".
    // Re-assert a plain cookie after load so CAPI/cookie stay Meta-correct.
    const timers = [0, 100, 500, 1000, 2000].map((ms) =>
      window.setTimeout(() => {
        try {
          ensureBrowserFbcCookie();
        } catch {
          // ignore
        }
      }, ms),
    );
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!isPublicMetaPagePath(pathname)) {
      return;
    }

    const cleanPath = normalizePathname(pathname);
    const key = getMetaPageViewKey(pathname, searchParams);
    const rawKey = getBrowserRawPageKey(pathname);
    if (lastKeyRef.current === key) {
      return;
    }

    const boot = window.__LEADCX_META__;
    const matchesBootstrap =
      Boolean(boot?.pixelBootstrapped) &&
      (boot?.initialPageViewKey === rawKey ||
        boot?.initialPageViewKey === key ||
        (!boot?.capiPageViewSent && boot?.initialPageViewPath === cleanPath));

    if (matchesBootstrap && boot) {
      // Head bootstrap already queued Pixel PageView for this URL — mirror CAPI once.
      lastKeyRef.current = key;
      if (!boot.capiPageViewSent && boot.initialPageViewEventId) {
        const eventId = boot.initialPageViewEventId;
        return dispatchOnceWithFbpWait(() => {
          if (boot.capiPageViewSent) {
            return;
          }
          boot.capiPageViewSent = true;
          const contentName = getMetaPageContentName(cleanPath);
          forwardCapiEvent(
            "PageView",
            eventId,
            contentName ? { content_name: contentName } : {},
          );
        });
      }
      return;
    }

    if (typeof window.fbq !== "function") {
      // Pixel stub / script still loading — retry briefly so SPA views are not skipped.
      const intervalId = window.setInterval(() => {
        if (typeof window.fbq !== "function") {
          return;
        }
        window.clearInterval(intervalId);
        if (lastKeyRef.current === key) {
          return;
        }
        lastKeyRef.current = key;
        trackPageView();
      }, 50);
      const timeoutId = window.setTimeout(() => {
        window.clearInterval(intervalId);
      }, 5000);
      return () => {
        window.clearInterval(intervalId);
        window.clearTimeout(timeoutId);
      };
    }

    lastKeyRef.current = key;
    trackPageView();
  }, [pathname, searchParams]);

  return null;
}

/** Client helper: load Pixel script after paint; track SPA PageViews. */
export function MetaPixel() {
  const pathname = usePathname();

  if (!FB_PIXEL_ID || pathname.startsWith("/embed")) {
    return null;
  }

  return (
    <>
      <Script
        id="meta-fbevents"
        src="https://connect.facebook.net/en_US/fbevents.js"
        strategy="afterInteractive"
        onLoad={() => {
          try {
            ensureBrowserFbcCookie();
          } catch {
            // ignore
          }
          if (window.__LEADCX_META__) {
            window.__LEADCX_META__.fbeventsReady = true;
          }
          window.dispatchEvent(new Event(FBEVENTS_READY_EVENT));
        }}
        onError={() => {
          if (window.__LEADCX_META__) {
            window.__LEADCX_META__.fbeventsReady = true;
          }
          window.dispatchEvent(new Event(FBEVENTS_READY_EVENT));
        }}
      />
      <Suspense fallback={null}>
        <PixelTracker />
      </Suspense>
    </>
  );
}
