export const FB_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || "971519495415239";

declare global {
  interface Window {
    fbq: (...args: unknown[]) => void;
  }
}

export const pageview = (eventID?: string) => {
  if (eventID) {
    window.fbq?.("track", "PageView", {}, { eventID });
    return;
  }

  window.fbq?.("track", "PageView");
};

export type TrackEventOptions = {
  eventID?: string;
};

export const track = (
  name: string,
  options: Record<string, unknown> = {},
  eventOptions: TrackEventOptions = {},
) => {
  const eventName = typeof name === "string" ? name.trim() : "";
  if (!eventName) {
    return;
  }

  if (eventOptions.eventID) {
    window.fbq?.("track", eventName, options, { eventID: eventOptions.eventID });
    return;
  }

  window.fbq?.("track", eventName, options);
};

/**
 * Advanced Matching — pass buyer details to the Pixel (Meta hashes them).
 * Only send fields we actually have.
 */
export function setPixelUserData(data: {
  em?: string;
  ph?: string;
  fn?: string;
  ln?: string;
  ct?: string;
  st?: string;
  zp?: string;
  country?: string;
  external_id?: string | string[];
}) {
  const payload: Record<string, string | string[]> = {};

  const email = data.em?.trim().toLowerCase();
  if (email && email.includes("@")) {
    payload.em = email;
  }

  const rawCountry = data.country?.trim().toLowerCase();
  const country = rawCountry && /^[a-z]{2}$/.test(rawCountry) ? rawCountry : undefined;
  if (country) {
    payload.country = country;
  }

  const phoneDigits = data.ph?.replace(/\D/g, "") ?? "";
  if (phoneDigits.length >= 10) {
    let ph = phoneDigits.replace(/^00+/, "");
    if (ph.startsWith("0") && ph.length >= 11) {
      ph = ph.replace(/^0+/, "");
    }
    const targetCountry = country ?? "us";
    if (ph.length === 10) {
      if (targetCountry === "in" && /^[6-9]\d{9}$/.test(ph)) {
        ph = `91${ph}`;
      } else if (
        (targetCountry === "us" || targetCountry === "ca") &&
        /^[2-9]\d{9}$/.test(ph)
      ) {
        ph = `1${ph}`;
      }
    }
    if (ph.length >= 10 && ph.length <= 15) {
      payload.ph = ph;
    }
  }

  const fn = data.fn?.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  if (fn) {
    payload.fn = fn;
  }

  const ln = data.ln?.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  if (ln) {
    payload.ln = ln;
  }

  const ct = data.ct?.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  if (ct) {
    payload.ct = ct;
  }

  const st = data.st?.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  if (st) {
    payload.st = st;
  }

  const zpRaw = data.zp?.trim().toLowerCase().replace(/[\s-]+/g, "");
  if (zpRaw) {
    payload.zp =
      (country ?? "us") === "us" && /^\d{5}/.test(zpRaw)
        ? zpRaw.slice(0, 5)
        : zpRaw;
  }

  if (typeof data.external_id === "string" && data.external_id.trim()) {
    payload.external_id = data.external_id.trim();
  } else if (Array.isArray(data.external_id)) {
    const ids = data.external_id.map((id) => id.trim()).filter(Boolean);
    if (ids.length === 1) {
      payload.external_id = ids[0];
    } else if (ids.length > 1) {
      payload.external_id = ids;
    }
  }

  if (Object.keys(payload).length === 0) {
    return;
  }

  try {
    window.fbq?.("set", "userData", payload);
  } catch {
    // Pixel must never break checkout.
  }
}
