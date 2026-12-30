"use client";

import { useEffect } from "react";

import { setPixelUserData, track } from "@/lib/fbpixel";
import { ensureBrowserFbcCookie } from "@/lib/meta/fbc";
import { getOrCreateBrowserMetaVisitorId } from "@/lib/meta/visitor-id";

const PURCHASE_TRACK_KEY = "leady_meta_pixel_purchase";
const trackedPurchaseEventIds = new Set<string>();

function hasTrackedPurchase(storageKey: string, eventId: string): boolean {
  if (trackedPurchaseEventIds.has(eventId)) {
    return true;
  }
  try {
    if (window.localStorage.getItem(storageKey) === "1") {
      return true;
    }
  } catch {
    // ignore storage restrictions
  }
  try {
    return window.sessionStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

function markPurchaseTracked(storageKey: string, eventId: string): void {
  trackedPurchaseEventIds.add(eventId);
  try {
    window.localStorage.setItem(storageKey, "1");
  } catch {
    // ignore storage restrictions
  }
  try {
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // ignore storage restrictions
  }
}

type MetaPixelPurchaseProps = {
  eventId: string;
  value?: number;
  currency?: string;
  contentName?: string;
  contentIds?: string[];
  numItems?: number;
  orderId?: string | null;
  /** Buyer email for Advanced Matching before Purchase. */
  email?: string | null;
  /** Buyer phone from Dodo (when available). */
  phone?: string | null;
  /** Buyer name from Dodo (when available). */
  fullName?: string | null;
  country?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
};

function splitName(fullName: string | null | undefined): {
  fn?: string;
  ln?: string;
} {
  if (!fullName?.trim()) return {};
  const parts = fullName
    .trim()
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return {};
  if (parts.length === 1) return { fn: parts[0] };
  return { fn: parts[0], ln: parts[parts.length - 1] };
}

export function MetaPixelPurchase({
  eventId,
  value,
  currency,
  contentName,
  contentIds,
  numItems,
  orderId,
  email,
  phone,
  fullName,
  country,
  city,
  state,
  zip,
}: MetaPixelPurchaseProps) {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const trimmedEventId = eventId.trim();
    if (!trimmedEventId) {
      return;
    }

    const storageKey = `${PURCHASE_TRACK_KEY}:${trimmedEventId}`;
    if (hasTrackedPurchase(storageKey, trimmedEventId)) {
      return;
    }

    const quantity = numItems ?? 1;
    const purchaseValue = value ?? 9.99;
    const itemPrice = quantity > 0 ? purchaseValue / quantity : purchaseValue;
    const ids = contentIds?.length ? contentIds : undefined;
    const { fn, ln } = splitName(fullName);
    const visitorId = getOrCreateBrowserMetaVisitorId();
    const externalIds = Array.from(
      new Set(
        [trimmedEventId, orderId?.trim(), visitorId].filter(
          (id): id is string => Boolean(id),
        ),
      ),
    );
    const resolvedCountry = country?.trim().toLowerCase() || "us";

    if (
      email ||
      phone ||
      fn ||
      ln ||
      city ||
      state ||
      zip ||
      externalIds.length > 0
    ) {
      setPixelUserData({
        ...(email ? { em: email } : {}),
        ...(phone ? { ph: phone } : {}),
        ...(fn ? { fn } : {}),
        ...(ln ? { ln } : {}),
        ...(city ? { ct: city } : {}),
        ...(state ? { st: state } : {}),
        ...(zip ? { zp: zip } : {}),
        country: resolvedCountry,
        ...(externalIds.length > 0 ? { external_id: externalIds } : {}),
      });
    }

    try {
      ensureBrowserFbcCookie();
    } catch {
      // Cookie write must never break Purchase tracking.
    }

    const isKids = ids?.some((id) => id === "kids-bundle");
    const contentCategory = isKids ? "kids_learning_bundle" : "digital_content";

    track(
      "Purchase",
      {
        value: purchaseValue,
        currency: (currency ?? "USD").toUpperCase(),
        ...(contentName ? { content_name: contentName } : {}),
        ...(ids
          ? {
              content_ids: ids,
              content_type: "product",
              content_category: contentCategory,
              contents: ids.map((id) => ({
                id,
                quantity,
                item_price: itemPrice,
              })),
            }
          : {}),
        num_items: quantity,
        ...(orderId?.trim() ? { order_id: orderId.trim() } : {}),
      },
      { eventID: trimmedEventId },
    );
    markPurchaseTracked(storageKey, trimmedEventId);
  }, [
    city,
    contentIds,
    contentName,
    country,
    currency,
    email,
    eventId,
    fullName,
    numItems,
    orderId,
    phone,
    state,
    value,
    zip,
  ]);

  return null;
}
