"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { readBrowserMetaClickIds } from "@/lib/meta/fbc";
import { getOrCreateBrowserMetaVisitorId } from "@/lib/meta/visitor-id";
import {
  trackStoreInitiateCheckout,
  trackStoreViewContent,
} from "@/lib/meta/store-track";
import type { StoreProductConfig } from "@/lib/store/product-content";

export type UseProductCheckoutOptions = {
  initialQuantity?: number;
};

export type UseProductCheckoutReturn = {
  /** Selected product options (e.g. format, license tier) */
  selections: Record<string, string>;
  /** Update an option selection */
  selectOption: (optionId: string, value: string) => void;
  /** Current quantity (defaults to 1) */
  quantity: number;
  /** Change quantity */
  setQuantity: (qty: number) => void;
  /** Calculated price per unit after option price adjustments */
  unitPrice: number;
  /** Total price for the order (unitPrice * quantity) */
  lineTotal: number;
  /** True while creating the Dodo checkout session or redirecting */
  startingCheckout: boolean;
  /** Any payment or network error message, or null */
  payError: string | null;
  /** Clear active error message */
  clearPayError: () => void;
  /**
   * Primary checkout action:
   * 1. Fires Meta InitiateCheckout tracking event (Pixel + CAPI)
   * 2. Calls /api/store/dodo/checkout to create a hosted Dodo session
   * 3. Redirects the buyer to Dodo Payments hosted checkout
   */
  handleBuy: () => Promise<void>;
  /** Reset checkout lock and loading state if needed */
  resetCheckoutUi: () => void;
};

/**
 * Shared technical checkout hook for all store product pages (Dodo Payments).
 *
 * Encapsulates:
 * - Meta Pixel & CAPI ViewContent tracking on mount
 * - Idle warmup of the Dodo checkout endpoint
 * - Session creation & hosted checkout redirect
 * - Back-button / bfcache `pageshow` lock reset
 */
export function useProductCheckout(
  product: StoreProductConfig,
  opts?: UseProductCheckoutOptions,
): UseProductCheckoutReturn {
  const [quantity, setQuantity] = useState(opts?.initialQuantity ?? 1);
  const [selections, setSelections] = useState<Record<string, string>>(
    product.defaultSelections ?? {},
  );
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const checkoutLock = useRef(false);
  const viewContentSent = useRef(false);

  const unitPrice = useMemo(() => {
    let total = product.price;
    if (product.options && product.options.length > 0) {
      for (const option of product.options) {
        const selected = selections[option.id];
        const match = option.values.find((v) => v.value === selected);
        if (match?.priceAdjust) total += match.priceAdjust;
      }
    }
    return total;
  }, [product.options, product.price, selections]);

  const lineTotal = unitPrice * quantity;

  // Track ViewContent on mount (deduped)
  useEffect(() => {
    if (viewContentSent.current) return;
    viewContentSent.current = true;
    trackStoreViewContent({
      value: product.price,
      currency: product.currency,
      contentName: product.title,
      contentIds: [product.contentId],
    });
  }, [product.contentId, product.currency, product.price, product.title]);

  // Warmup Dodo checkout route after first paint
  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: number | undefined;

    const win = window as Window & {
      requestIdleCallback?: (
        callback: IdleRequestCallback,
        options?: IdleRequestOptions,
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const runWarmup = () => {
      if (cancelled) return;
      void fetch("/api/store/dodo/checkout", {
        method: "GET",
        cache: "no-store",
      }).catch(() => undefined);
    };

    const scheduleIdle = () => {
      if (cancelled) return;
      if (typeof win.requestIdleCallback === "function") {
        idleId = win.requestIdleCallback(() => runWarmup(), { timeout: 2500 });
      } else {
        timeoutId = window.setTimeout(runWarmup, 2000);
      }
    };

    if (document.readyState === "complete") {
      scheduleIdle();
    } else {
      const onLoad = () => scheduleIdle();
      window.addEventListener("load", onLoad, { once: true });
      return () => {
        cancelled = true;
        window.removeEventListener("load", onLoad);
        if (idleId != null) win.cancelIdleCallback?.(idleId);
        if (timeoutId != null) window.clearTimeout(timeoutId);
      };
    }

    return () => {
      cancelled = true;
      if (idleId != null) win.cancelIdleCallback?.(idleId);
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, []);

  // Reset checkout lock when navigated back via browser history / bfcache
  useEffect(() => {
    function onPageShow() {
      checkoutLock.current = false;
      setStartingCheckout(false);
    }

    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  function selectOption(optionId: string, value: string) {
    setSelections((prev) => ({ ...prev, [optionId]: value }));
  }

  function resetCheckoutUi() {
    checkoutLock.current = false;
    setStartingCheckout(false);
  }

  function clearPayError() {
    setPayError(null);
  }

  async function handleBuy() {
    if (checkoutLock.current || startingCheckout) return;

    checkoutLock.current = true;
    setPayError(null);
    setStartingCheckout(true);

    trackStoreInitiateCheckout({
      value: lineTotal,
      currency: product.currency,
      quantity,
      contentName: product.title,
      contentIds: [product.contentId],
    });

    try {
      const clickIds = readBrowserMetaClickIds();
      const visitorId = getOrCreateBrowserMetaVisitorId();
      const res = await fetch("/api/store/dodo/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: product.slug,
          quantity,
          selections,
          eventSourceUrl:
            typeof window !== "undefined" ? window.location.href : undefined,
          ...(clickIds.fbp ? { fbp: clickIds.fbp } : {}),
          ...(clickIds.fbc ? { fbc: clickIds.fbc } : {}),
          ...(visitorId ? { visitorId } : {}),
        }),
        cache: "no-store",
      });

      const data = (await res.json()) as {
        ok?: boolean;
        checkoutUrl?: string;
        sessionId?: string;
        error?: { message?: string };
      };

      if (!res.ok || !data.ok || !data.checkoutUrl) {
        throw new Error(data.error?.message ?? "Could not start checkout.");
      }

      const targetUrl = new URL(data.checkoutUrl);
      if (
        targetUrl.protocol !== "https:" ||
        (targetUrl.hostname !== "dodopayments.com" &&
          !targetUrl.hostname.endsWith(".dodopayments.com"))
      ) {
        throw new Error("Invalid checkout destination.");
      }

      window.location.assign(targetUrl.toString());
    } catch (error) {
      setPayError(
        error instanceof Error ? error.message : "Could not start payment.",
      );
      resetCheckoutUi();
    }
  }

  return {
    selections,
    selectOption,
    quantity,
    setQuantity,
    unitPrice,
    lineTotal,
    startingCheckout,
    payError,
    clearPayError,
    handleBuy,
    resetCheckoutUi,
  };
}
