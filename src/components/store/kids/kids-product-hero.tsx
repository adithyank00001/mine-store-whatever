"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleCheck,
  Lock,
  X,
  ZoomIn,
} from "lucide-react";

import { cloudinaryDeliveryUrl } from "@/lib/store/cloudinary";
import { ProductImage } from "@/components/store/product-image";
import { ProductStars } from "@/components/store/product-stars";
import { DodoLogo } from "@/components/store/shared/dodo-logo";
import { OfferCountdown } from "@/components/store/shared/offer-countdown";
import { StoreBuyCtaButton } from "@/components/store/store-buy-cta-button";
import { useProductCheckout } from "@/lib/store/hooks/use-product-checkout";
import { formatMoney, formatReviewCount } from "@/lib/store/product-format";
import type { StoreProductConfig } from "@/lib/store/product-content";
import { cn } from "@/lib/utils";

import { ProductVideo } from "@/components/store/product-video";

const ProductImageZoomLightbox = dynamic(
  () =>
    import("@/components/store/product-image-zoom-lightbox").then(
      (m) => m.ProductImageZoomLightbox,
    ),
  { ssr: false },
);

function prefetchZoomLightbox() {
  void import("@/components/store/product-image-zoom-lightbox");
}

type Props = {
  product: StoreProductConfig;
};

/**
 * Gallery + buy box + sticky CTA.
 * CTA → InitiateCheckout (Pixel + CAPI) + Dodo Payments hosted checkout.
 */
export function KidsProductHero({ product }: Props) {
  const [activeImage, setActiveImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const {
    selections,
    selectOption,
    unitPrice,
    lineTotal,
    startingCheckout,
    payError,
    handleBuy,
  } = useProductCheckout(product);

  const buyLabel = product.buyButtonLabel;
  const buyButtonText = startingCheckout ? "Opening checkout…" : buyLabel;
  const stickyBuyLabel =
    product.stickyBuyButtonLabel ?? "Get Learning Worksheets ($9.99)";
  const stickyBuyButtonText = startingCheckout
    ? "Opening checkout…"
    : stickyBuyLabel;

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 xl:gap-20">
        <section aria-label="Product images" className="store-gallery">
          <div className="store-rating-badge">
            <span className="store-rating-stars" aria-hidden>⭐⭐⭐⭐⭐</span>
            <span className="store-rating-text">
              <strong>4.9</strong>/5{" "}
              <span className="store-rating-count">(2,400+ Happy Parents)</span>
            </span>
          </div>
          <button
            type="button"
            className="store-main-image store-main-image-zoom"
            onClick={() => setZoomOpen(true)}
            onPointerEnter={prefetchZoomLightbox}
            onFocus={prefetchZoomLightbox}
            aria-label="Open image zoom"
          >
            <ProductImage
              src={product.images[activeImage]?.src ?? product.images[0].src}
              alt={product.images[activeImage]?.alt ?? product.images[0].alt}
              priority
              sizes="(max-width: 1024px) 100vw, 52vw"
            />
            {product.socialProofTag ? (
              <span className="store-social-proof">
                {product.socialProofTag}
              </span>
            ) : null}
            <span className="store-zoom-cue">
              <ZoomIn className="size-3.5" />
              Click to zoom
            </span>
          </button>

          <div
            className="mt-3 grid gap-2.5 sm:mt-4 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${Math.min(product.images.length, 4)}, minmax(0, 1fr))`,
            }}
          >
            {product.images.map((image, index) => {
              const selected = index === activeImage;
              return (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn("store-thumb", selected && "is-active")}
                  aria-label={`Show image ${index + 1}`}
                  aria-pressed={selected}
                >
                  <ProductImage
                    src={image.src}
                    alt=""
                    sizes="120px"
                    width={150}
                  />
                </button>
              );
            })}
          </div>
        </section>

        <section className="store-buybox" aria-label="Buy product">
          {product.eyebrow?.trim() ? (
            <p className="store-eyebrow">{product.eyebrow.trim()}</p>
          ) : null}
          <h1 className="store-title">{product.title}</h1>
          <h3 className="store-subtitle-heading">{product.subtitle}</h3>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <ProductStars rating={product.rating} />
            <span className="text-sm text-[var(--store-muted)]">
              {product.rating.toFixed(1)} ·{" "}
              {formatReviewCount(product.reviewCount)} Happy Parents
            </span>
          </div>

          <div className="store-before-after mt-4 mix-blend-multiply">
            <Image
              src={cloudinaryDeliveryUrl(
                "https://res.cloudinary.com/ntv0bhpy/image/upload/v1792164333/BEFORE_1.png",
                { width: 900, quality: "eco" },
              )}
              alt="Before: screen addiction vs After: happy engaged learning"
              width={938}
              height={675}
              className="h-auto w-full object-contain"
              priority
              unoptimized
            />
          </div>

          <ul className="store-highlights">
            {product.highlights.map((item) => {
              const text = typeof item === "string" ? item : item.text;
              const badge = typeof item === "string" ? undefined : item.badge;
              const worth = typeof item === "string" ? undefined : item.worth;
              const points =
                typeof item === "string" ? undefined : item.points;
              const isBonusHighlight = Boolean(
                badge && /bonus|🎁/i.test(badge),
              );
              const hasBonusPoints = Boolean(points && points.length > 0);
              return (
                <li
                  key={text}
                  className={
                    isBonusHighlight ? "store-highlight-bonus" : undefined
                  }
                >
                  {isBonusHighlight ? (
                    <span className="store-highlight-emoji" aria-hidden="true">
                      🔥
                    </span>
                  ) : (
                    <CircleCheck
                      className="size-4 shrink-0 text-[var(--store-accent)]"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  )}
                  {hasBonusPoints ? (
                    <div className="store-highlight-bonus-body">
                      <p className="store-highlight-bonus-urgency">
                        Only Available Today
                      </p>
                      <div className="store-highlight-bonus-top">
                        {badge ? (
                          <span className="store-highlight-badge">{badge}</span>
                        ) : null}
                        {worth ? (
                          <span className="store-highlight-worth">{worth}</span>
                        ) : null}
                      </div>
                      <ul className="store-highlight-bonus-points">
                        {points!.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (() => {
                    const colonIdx = text.indexOf(":");
                    const hasColon = colonIdx !== -1;
                    const headingText = hasColon ? text.slice(0, colonIdx).trim() : text;
                    const subText = hasColon ? text.slice(colonIdx + 1).trim() : null;
                    return (
                      <span className="store-highlight-text">
                        {badge ? (
                          <span className="store-highlight-badge">{badge}</span>
                        ) : null}
                        <span className="store-highlight-heading">{headingText}</span>
                        {subText ? (
                          <span className="store-highlight-sub">{subText}</span>
                        ) : null}
                      </span>
                    );
                  })()}
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-col items-center justify-center text-center">
            {/* Price & Original Price */}
            <div className="flex flex-wrap items-baseline justify-center gap-2.5 sm:gap-3">
              <p className="store-price">
                {formatMoney(unitPrice, product.currencySymbol)}
              </p>
              {product.compareAtPrice != null ? (
                <p className="store-compare">
                  {formatMoney(product.compareAtPrice, product.currencySymbol)}
                </p>
              ) : null}
            </div>

            {/* Discount % Badge Under Price */}
            {product.compareAtPrice != null &&
              product.compareAtPrice > unitPrice ? (
              <div className="mt-1.5 flex items-center justify-center">
                <span className="store-save">
                  {Math.round(
                    ((product.compareAtPrice - unitPrice) /
                      product.compareAtPrice) *
                    100,
                  )}
                  % OFF
                </span>
              </div>
            ) : null}

            <OfferCountdown />
          </div>

          {product.options.length > 0 ? (
            <div className="mt-8 space-y-6">
              {product.options.map((option) => (
                <div key={option.id}>
                  <div className="mb-2.5 flex items-baseline justify-between gap-3">
                    <p className="store-option-label">{option.name}</p>
                    <p className="text-sm text-[var(--store-muted)]">
                      {
                        option.values.find(
                          (v) => v.value === selections[option.id],
                        )?.label
                      }
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {option.values.map((value) => {
                      const selected = selections[option.id] === value.value;
                      return (
                        <button
                          key={value.value}
                          type="button"
                          onClick={() => selectOption(option.id, value.value)}
                          className={cn("store-chip", selected && "is-active")}
                        >
                          {value.label}
                          {value.priceAdjust ? (
                            <span className="opacity-70">
                              {" "}
                              +
                              {formatMoney(
                                value.priceAdjust,
                                product.currencySymbol,
                              )}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div id="buy" className="mt-8 space-y-3">
            <div className="flex justify-center">
              <StoreBuyCtaButton
                onClick={() => void handleBuy()}
                disabled={startingCheckout}
                busy={startingCheckout}
              >
                {buyButtonText}
              </StoreBuyCtaButton>
            </div>
            {payError ? (
              <p className="text-center text-sm text-red-600" role="alert">
                {payError}
              </p>
            ) : null}
            <div className="store-pay-secure" aria-label="Secured by Dodo Payments">
              <Lock className="size-3.5 shrink-0 text-[var(--store-accent)]" />
              <span>Secured by</span>
              <DodoLogo />
            </div>
          </div>

          <h2
            className="mt-8 text-center sm:text-left text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#1e40af] leading-tight"
            style={{ fontFamily: "var(--font-store-display), Fredoka, ui-rounded, sans-serif" }}
          >
            Happy Kids = Happy Parents
          </h2>

          <ProductVideo />

          {/* Problem & Solution Card (Dark Background Theme) */}
          <div className="mt-8 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 sm:p-7 shadow-xl text-white">
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-950/80 px-3 py-1 text-xs font-bold text-rose-300 border border-rose-800/80">
                <AlertCircle className="size-3.5 text-rose-400" />
                Parent Alert • Child Development
              </span>
            </div>

            <h3
              className="mt-3 text-center text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight"
              style={{ fontFamily: "var(--font-store-display), Fredoka, ui-rounded, sans-serif" }}
            >
              Do You Know?
            </h3>
            <p className="mt-1.5 text-center text-sm sm:text-base font-medium text-slate-300">
              Excessive mobile screen time is secretly hurting your child&apos;s daily growth:
            </p>

            {/* Negative Impacts - Light Cards */}
            <div className="mt-5 space-y-3">
              <div className="flex items-start gap-3.5 rounded-2xl border border-white/90 bg-white p-4 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 border border-rose-200 mt-0.5">
                  <X className="size-4" strokeWidth={2.5} />
                </span>
                <div className="text-sm leading-relaxed text-slate-700">
                  <strong className="font-extrabold text-slate-900">Weak Focus:</strong>{" "}
                  Cannot sit in one place, easily distracted, and struggles to pay attention.
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-white/90 bg-white p-4 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 border border-rose-200 mt-0.5">
                  <X className="size-4" strokeWidth={2.5} />
                </span>
                <div className="text-sm leading-relaxed text-slate-700">
                  <strong className="font-extrabold text-slate-900">Severe Emotional Disconnect:</strong>{" "}
                  Zombie-like staring, loss of eye contact, and severe anxiety or crying fits whenever the phone is taken away.
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-white/90 bg-white p-4 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 border border-rose-200 mt-0.5">
                  <X className="size-4" strokeWidth={2.5} />
                </span>
                <div className="text-sm leading-relaxed text-slate-700">
                  <strong className="font-extrabold text-slate-900">Permanent Academic Lag:</strong>{" "}
                  A complete lack of focus and severely delayed writing skills, leaving them permanently behind their classmates.
                </div>
              </div>
            </div>

            {/* Downward pointing thick block arrow in normal green color towards the solution box */}
            <div className="my-3 sm:my-3.5 flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-10 sm:size-12 text-[#22c55e] drop-shadow-md"
                aria-hidden="true"
              >
                <path d="M12 22l-9-9h5V2h8v11h5L12 22z" />
              </svg>
            </div>

            {/* The Easy Solution Card (White Background & Normal White Border) */}
            <div className="rounded-2xl border border-white/90 bg-white p-5 sm:p-6 shadow-md text-slate-900">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-green-700">
                <CheckCircle2 className="size-4 text-green-600" />
                <span>The Easy Solution</span>
              </div>

              <div className="mt-3 flex items-start gap-3">
                <span className="text-2xl sm:text-3xl select-none leading-none mt-0.5">💬</span>
                <div className="space-y-2 text-base sm:text-lg lg:text-xl font-bold text-slate-900 leading-snug">
                  <p>
                    Instead of constantly saying{" "}
                    <mark className="inline-block rounded-lg bg-amber-200/90 px-2 py-0.5 font-black text-slate-950 border border-amber-300 shadow-xs not-italic">
                      “Put the phone away!”
                    </mark>
                  </p>
                  <p className="font-extrabold text-slate-900">
                    Give your child something they{" "}
                    <mark className="inline-block rounded-lg bg-green-200 px-2 py-0.5 font-black text-green-950 border border-green-400 shadow-xs not-italic">
                      actually WANT to do.
                    </mark>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="store-sticky-buy">
        <div className="store-sticky-buy-inner">
          <div className="store-sticky-buy-price">
            <span className="store-sticky-buy-now">
              {formatMoney(lineTotal, product.currencySymbol)}
            </span>
            {product.compareAtPrice != null ? (
              <span className="store-sticky-buy-was">
                {formatMoney(product.compareAtPrice, product.currencySymbol)}
              </span>
            ) : null}
          </div>
          <div className="store-sticky-buy-actions">
            <p className="text-center lg:text-left text-sm sm:text-base font-black tracking-tight text-red-600 leading-tight">
              Stop your kid&apos;s screen addiction before it&apos;s too late.
            </p>
            <StoreBuyCtaButton
              onClick={() => void handleBuy()}
              disabled={startingCheckout}
              busy={startingCheckout}
              buttonClassName="min-h-[2.85rem] px-4 sm:px-6 text-[15px] sm:text-base"
              className="w-full lg:w-auto lg:min-w-[15rem] lg:shrink-0"
              pulse
            >
              {stickyBuyButtonText}
            </StoreBuyCtaButton>
            {payError ? (
              <p
                className="text-center text-[11px] leading-snug text-red-600"
                role="alert"
              >
                {payError}
              </p>
            ) : (
              <div
                className="store-pay-secure store-pay-secure-sticky"
                aria-label="Secured by Dodo Payments"
              >
                <Lock className="size-3 shrink-0 text-[var(--store-accent)]" />
                <span>Secured by</span>
                <DodoLogo className="store-dodo-logo-sm" />
              </div>
            )}
          </div>
        </div>
      </div>

      {zoomOpen ? (
        <ProductImageZoomLightbox
          src={product.images[activeImage]?.src ?? product.images[0].src}
          alt={product.images[activeImage]?.alt ?? product.images[0].alt}
          onClose={() => setZoomOpen(false)}
        />
      ) : null}
    </>
  );
}
