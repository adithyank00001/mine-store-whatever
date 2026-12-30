"use client";

import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import "./kids-kosha.css";
import { DodoLogo } from "@/components/store/shared/dodo-logo";
import { UsPaymentMethods } from "@/components/store/shared/us-payment-methods";
import { useProductCheckout } from "@/lib/store/hooks/use-product-checkout";
import type { StoreProductConfig } from "@/lib/store/product-content";
import { formatMoney } from "@/lib/store/product-format";

export function KidsKoshaPage({ product }: { product: StoreProductConfig }) {
  const { handleBuy, startingCheckout, payError, unitPrice } =
    useProductCheckout(product);
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const priceLabel = formatMoney(unitPrice, product.currencySymbol);
  const compareAtLabel =
    product.compareAtPrice != null
      ? formatMoney(product.compareAtPrice, product.currencySymbol)
      : "$49.99";

  useEffect(() => {
    if (payError) {
      toast.error(payError);
    }
  }, [payError]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveModal(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (activeModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [activeModal]);

  const onBuyClick = (e: React.MouseEvent) => {
    e.preventDefault();
    void handleBuy();
  };

  return (
    <div style={{ minHeight: "100vh", width: "100%", maxWidth: "100vw", overflowX: "hidden", background: "#ffffff", margin: 0, padding: 0 }}>
      <div className="ss">

  <div className="top">Offer Valid Only For Today <s>{compareAtLabel}</s> <b>{priceLabel} Only</b></div>

  <section className="hero">
    <div className="w">
      <div>
        <h1>15,000+ printable worksheets that make learning <span>screen-free and fun</span></h1>
        <p className="lead">Tracing, counting, mazes, coloring and cut-and-glue pages for ages 2 to 7. Print at home and hand your child a new activity every day.</p>
        <ul className="chips"><li>Age 2 to 7</li><li>Print on Letter or A4</li><li>Use for lifetime</li><li>Free new updates</li></ul>
        <div className="pricebox">
          <a
            className="btn"
            href="#buy"
            onClick={onBuyClick}
            aria-busy={startingCheckout}
          >
            {startingCheckout ? "Opening checkout…" : `Buy now for ${priceLabel}`}
            <small></small>
          </a>
          <div className="price"><s>{compareAtLabel}</s><b>{priceLabel}</b><small>One-time payment</small></div>
        </div>
        <p className="micro"><b>✓ Instant download</b> · 100% secure payment · Pay with Card, Apple Pay or Google Pay</p>
      </div>
      <div className="box"><img decoding="async" src="/wp-content/uploads/2026/10/Kids-Learning-Worksheets-Hero.webp" alt="15,000+ printable kids worksheets bundle" width="600" height="600" fetchPriority="high" /></div>
    </div>
  </section>

  <section style={{ padding: "30px 0 6px" }}>
    <div className="w">
      <div className="ticket">
        <div><div className="faces"><i>👩</i><i>👨</i><i>👩‍🦱</i><i>🧑</i></div><b>35,000+</b><span>parents have bought it</span></div>
        <div><span className="st">★★★★★ 4.9</span><b>4,000+</b><span>parent reviews</span></div>
      </div>
    </div>
  </section>

  
  <section className="car">
    <div className="w">
      <h2 className="h2">Flip through real worksheet pages</h2>
      <p className="sub">Every page is clear, colorful and easy for small hands.</p>
      <p className="swipe">Swipe to see more ›</p>
    </div>
    <div className="track" tabIndex={0} aria-label="Sample worksheet pages">
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-09-30T002235.157.webp" alt="Alphabet tracing worksheet" /><figcaption>Alphabet Tracing</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-09-30T002320.702.webp" alt="Count and write worksheet" /><figcaption>Count and Write</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-09-30T002340.207.webp" alt="Maze game worksheet" /><figcaption>Maze Game</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-09-30T002503.512.webp" alt="Learn numbers worksheet" /><figcaption>Learn Numbers</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-09-30T002525.878.webp" alt="Picture addition worksheet" /><figcaption>Picture Addition</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-09-30T002540.931.webp" alt="Pattern worksheet" /><figcaption>What Comes Next?</figcaption></figure>
    </div>
    <div className="w center" style={{ marginTop: "14px" }}>
      <a className="btn" href="#buy" onClick={onBuyClick} aria-busy={startingCheckout}>
        {startingCheckout ? "Opening checkout…" : `Buy now for ${priceLabel}`}
        <small></small>
      </a>
    </div>
  </section>

  
  <section className="sec">
    <div className="w">
      <h2 className="h2">Worksheets your child will enjoy</h2>
      <p className="sub">A few of the many types inside. You get thousands more like these.</p>
      <div className="gal">
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-10-01T005608.441.webp" alt="Alphabet tracing worksheet" /><figcaption>Alphabet Tracing</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-10-01T005615.312.webp" alt="Count and write worksheet" /><figcaption>Count and Write</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-10-01T005629.325.webp" alt="Maze game worksheet" /><figcaption>Maze Game</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-10-01T005638.833.webp" alt="Learn numbers worksheet" /><figcaption>Learn Numbers</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-10-01T005657.005.webp" alt="Picture addition worksheet" /><figcaption>Picture Addition</figcaption></figure>
        <figure><img decoding="async" loading="lazy" width="300" height="400" src="/wp-content/uploads/2026/09/Untitled-design-2026-10-01T005646.749.webp" alt="Pattern worksheet" /><figcaption>What Comes Next?</figcaption></figure>
      </div>
      <p className="more">+ 15,000 more worksheets, all for {priceLabel}</p>
      <div className="center" style={{ marginTop: "14px" }}>
        <a className="btn" href="#buy" onClick={onBuyClick} aria-busy={startingCheckout}>
          {startingCheckout ? "Opening checkout…" : "Yes, I want all worksheets"}
          <small></small>
        </a>
      </div>
    </div>
  </section>

  <section className="sec" style={{ background: "#fff", paddingTop: 0 }}>
    <div className="w">
      <h2 className="h2">How it works: 3 easy steps</h2>
      <p className="sub">You can start in 10 minutes.</p>
      <div className="steps">
        <div><span>1</span><h3>Pay {priceLabel}</h3><p>Pay securely by card, Apple Pay or Google Pay. It takes 1 minute.</p></div>
        <div><span>2</span><h3>Download the PDF files</h3><p>After payment, your download unlocks right away and arrives by email.</p></div>
        <div><span>3</span><h3>Print and start</h3><p>Print on standard US Letter or A4 paper at home or at a local print shop.</p></div>
      </div>
    </div>
  </section>

  <section className="sec inside">
    <div className="w">
      <h2 className="h2">What you get inside</h2>
      <p className="sub">You pay once and get all these worksheets.</p>
      <div className="l">
        <ul className="list">
          <li><b>3,000+</b> coloring and drawing worksheets</li>
          <li><b>1,300+</b> English alphabet and number worksheets</li>
          <li><b>1,000+</b> cut and paste worksheets</li>
          <li><b>300+</b> number and counting worksheets</li>
          <li><b>300+</b> word search worksheets</li>
          <li><b>40+</b> skills with a progress tracker, and handwriting practice sheets</li>
          <li className="free">Free bonus: Printable Ebooks</li>
          <li className="free">Free bonus: all new updates in future</li>
          <li className="total">All this for just <b>{priceLabel}</b>. Less than a penny per worksheet.</li>
        </ul>
      </div>
    </div>
  </section>

  
  <section className="sec">
    <div className="w">
      <h2 className="h2">One bundle for every stage</h2>
      <p className="sub">Toddler, Preschool, Pre-K, Kindergarten or 1st Grade? You do not need to buy separately. Pick the pages that match your child&apos;s level.</p>
      <div className="plan">
        <div><b>Toddler</b><p>Age 2 to 3<br />Coloring, drawing, shapes</p></div>
        <div><b>Preschool</b><p>Age 3 to 4<br />Alphabet tracing, numbers, pencil practice</p></div>
        <div><b>Pre-K</b><p>Age 4 to 5<br />Writing letters, counting, mazes, cut and paste</p></div>
        <div><b>Kindergarten</b><p>Age 5 to 6<br />Number writing, picture addition, patterns</p></div>
        <div><b>1st Grade</b><p>Age 6 to 7<br />Word search, handwriting, practice sheets</p></div>
      </div>
      <p className="more">Buy once and use for all your children, as they grow</p>
      <div className="center" style={{ marginTop: "14px" }}>
        <a className="btn" href="#buy" onClick={onBuyClick} aria-busy={startingCheckout}>
          {startingCheckout ? "Opening checkout…" : `Get all levels for ${priceLabel}`}
          <small></small>
        </a>
      </div>
    </div>
  </section>

  <section className="sec">
    <div className="w">
      <h2 className="h2">A simple week plan for your child</h2>
      <p className="sub">Just 15 minutes a day, Monday to Friday. A new skill every day.</p>
      <div className="plan">
        <div><b>Mon</b><p>Write A to Z</p></div>
        <div><b>Tue</b><p>Counting</p></div>
        <div><b>Wed</b><p>Maze game</p></div>
        <div><b>Thu</b><p>Coloring</p></div>
        <div><b>Fri</b><p>Cut and paste</p></div>
      </div>
      <div className="fun"><b>🎉 Sat and Sun are Funday!</b><p>No worksheets. Just play, relax and show family what your child made this week.</p></div>
    </div>
  </section>

  <section className="sec" style={{ background: "var(--lav)" }}>
    <div className="w">
      <h2 className="h2">Why parents love it</h2>
      <p className="sub">Less screen time, more hands-on learning.</p>
      <div className="ben">
        <div><span>📵</span><h3>No screen time</h3><p>Replace cartoons with activities that keep your child busy and thinking.</p></div>
        <div><span>✏️</span><h3>School ready</h3><p>Letters, numbers, shapes and pencil practice for preschool through 1st grade.</p></div>
        <div><span>🧒</span><h3>Independent</h3><p>Easy pages your child can do alone. It builds focus and confidence.</p></div>
        <div><span>🖨️</span><h3>Print anytime</h3><p>Print as many copies as you want, for all your children.</p></div>
      </div>
    </div>
  </section>

  
  <section className="sec proof">
    <div className="w">
      <h2 className="h2">What parents say</h2>
      <p className="sub">Parents share how worksheets helped their children.</p>
      <div className="chat">
        <figure><div className="stars" aria-label="5 out of 5">★★★★★</div><blockquote>My son used to ask for my tablet every evening after dinner. Now he asks for his maze sheet. I print 2 pages daily and this is the most peaceful part of our day.</blockquote><figcaption><b>Emily S.</b>, Austin, TX · Mom of a 4-year-old</figcaption></figure>
        <figure><div className="stars" aria-label="5 out of 5">★★★★★</div><blockquote>We have twins, so we print 2 copies of every page. In 3 weeks, they haven&apos;t repeated a single worksheet. Unbeatable value for {priceLabel}.</blockquote><figcaption><b>Michael &amp; Sarah M.</b>, Denver, CO · Parents of twins</figcaption></figure>
        <figure><div className="stars" aria-label="5 out of 5">★★★★★</div><blockquote>Her pencil grip got noticeably stronger in just 2 weeks with the tracing practice pages. I did not expect this much variety for {priceLabel}.</blockquote><figcaption><b>Jessica K.</b>, Seattle, WA · Mom of a 3-year-old</figcaption></figure>
        <figure><div className="stars" aria-label="5 out of 5">★★★★★</div><blockquote>Kindergarten is starting soon and I wanted my son to feel confident. Alphabet, numbers, and cut-and-paste sheets are all in one download. Worth way more than {priceLabel}.</blockquote><figcaption><b>Amanda R.</b>, Chicago, IL · Mom of a 5-year-old</figcaption></figure>
        <figure><div className="stars" aria-label="5 out of 5">★★★★★</div><blockquote>I printed a big binder at our local print shop in black and white and the quality came out crisp and clean. Keeps my 6-year-old happily busy after school.</blockquote><figcaption><b>David V.</b>, Tampa, FL · Dad of a 6-year-old</figcaption></figure>
        <figure><div className="stars" aria-label="5 out of 5">★★★★★</div><blockquote>I use the word search and counting sheets with my tutoring students as well. Easily the best value printable pack I have ever bought.</blockquote><figcaption><b>Rachel T.</b>, Columbus, OH · Teacher and mom of two</figcaption></figure>
      </div>
      <div className="center">
        <a className="btn" href="#buy" onClick={onBuyClick} aria-busy={startingCheckout}>
          {startingCheckout ? "Opening checkout…" : `Yes, I want it for ${priceLabel}`}
          <small></small>
        </a>
      </div>
    </div>
  </section>

  <section className="sec" id="buy">
    <div className="w">
      <div className="offer">
        <h2>Get all 15,000+ worksheets</h2>
        <p style={{ color: "var(--mute)" }}>Plus free ebooks and new updates.</p>
        <p className="micro"><b>★★★★★ 4.9</b> Loved by 35,000+ parents · 4,000+ reviews</p>
        <div className="price"><s>{compareAtLabel}</s><b>{priceLabel}</b><small>Pay once · use for lifetime</small></div>
        <p className="per">15,000+ printable pages for one low price</p>
        <a
          className="btn"
          href="#buy"
          style={{ width: "100%" }}
          onClick={onBuyClick}
          aria-busy={startingCheckout}
        >
          {startingCheckout ? "Opening checkout…" : `Buy now for ${priceLabel}`}
          <small></small>
        </a>
        {payError ? (
          <p className="mt-3 text-sm font-medium text-red-600" role="alert">
            {payError}
          </p>
        ) : null}
        <div style={{ marginTop: "18px" }}>
          <UsPaymentMethods />
          <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600" aria-label="Secured by Dodo Payments">
            <Lock className="size-3.5 shrink-0 text-emerald-600" />
            <span>Secured by</span>
            <DodoLogo />
          </div>
        </div>
        <p className="guar">🛡️ Instant download · Free help if any file does not open</p>
        <p className="digital">📥 <b>Printable PDF files</b>, delivered instantly. This is a digital product, so no physical book is shipped.</p>
      </div>
    </div>
  </section>

  <section className="sec faq" style={{ paddingTop: "20px" }}>
    <div className="w">
      <h2 className="h2" style={{ marginBottom: "24px" }}>Questions parents ask</h2>
      <div className="l">
        <details><summary>Which ages is it for?</summary><p>For children aged 2 to 7. Great for toddlers, preschool, pre-K, kindergarten, and 1st grade.</p></details>
        <details><summary>I need worksheets only for Preschool (or Kindergarten). Do I have to buy separately?</summary><p>No. There is one bundle for all stages, from toddler to 1st grade, with no separate level packs. You pay {priceLabel} once and use the pages that match your child&apos;s level as they grow.</p></details>
        <details><summary>Will I get a physical workbook shipped to my home?</summary><p>No. This is a 100% digital, printable product. You receive PDF files to download instantly, and you can print the worksheets yourself at home or at a local print shop. Nothing is shipped by mail.</p></details>
        <details><summary>How will I get the files?</summary><p>Right after checkout, your download page opens automatically and we also email your PDF package. Bookmark the page or save the files to keep lifetime access.</p></details>
        <details><summary>Can I open the files on my phone or tablet?</summary><p>Yes. The files are standard PDFs and open on any iPhone, Android phone, iPad, Mac, or PC. For printing, open on a computer or print straight from your phone via AirPrint/wireless printer.</p></details>
        <details><summary>What do I need for printing?</summary><p>Any home printer or nearby print shop with standard US Letter or A4 paper. Every worksheet is designed to look sharp in both color and black &amp; white.</p></details>
        <details><summary>How can I pay?</summary><p>You can pay with any major credit or debit card (Visa, Mastercard, American Express), Apple Pay, or Google Pay through Dodo Payments. All payments are SSL encrypted—we never see or store your card details.</p></details>
        <details><summary>What if a file does not open or I have a question?</summary><p>Email us anytime at <a href="mailto:support@byepanda.com" style={{ color: "var(--ink)", fontWeight: 700, textDecoration: "underline" }}>support@byepanda.com</a> or reach out via our <a href="/contact" style={{ color: "var(--ink)", fontWeight: 700, textDecoration: "underline" }}>contact page</a>. We will promptly send a fresh link or assist you with your files.</p></details>
      </div>
    </div>
  </section>

  <section className="final">
    <div className="w">
      <h2>Start today. Give your child a great daily habit.</h2>
      <p>15,000+ worksheets for just {priceLabel}. Download and print in minutes.</p>
      <a className="btn" href="#buy" onClick={onBuyClick} aria-busy={startingCheckout}>
        {startingCheckout ? "Opening checkout…" : `Buy now for ${priceLabel}`}
        <small></small>
      </a>
      <p className="micro">Instant download · 100% secure payment via Dodo Payments</p>
    </div>
  </section>

  <footer className="foot">
    <div className="w">
      <nav aria-label="Legal and support links">
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms-of-service">Terms of Service</a>
        <a href="/refund-policy">Refund Policy</a>
        <a href="/contact">Contact Us</a>
      </nav>
      <p>&copy; {new Date().getFullYear()} ByePanda · Instant Digital Delivery</p>
      <small>Printable PDF files delivered digitally right after purchase. No physical item is shipped.</small>
    </div>
  </footer>

  <div className="stick">
    <div className="stick-urgency">
      <span>Offer Ends Today. </span>
      <span className="hurry">HURRY UP!</span>
    </div>
    <div className="stick-row">
      <span><b>{priceLabel}</b> <s style={{ color: "#9a95ad", fontSize: "13px" }}>{compareAtLabel}</s></span>
      <a className="btn" href="#buy" onClick={onBuyClick} aria-busy={startingCheckout}>
        {startingCheckout ? "Opening…" : "Buy now"}
      </a>
    </div>
  </div>
</div>

<div id="modal-about-us" className={`policy-modal ${activeModal === "modal-about-us" ? "active" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setActiveModal(null); }}>
  <div className="policy-modal-card">
    <button type="button" className="policy-modal-close" onClick={() => setActiveModal(null)} aria-label="Close modal">&times;</button>
    <div className="kids-kosha-about">
  <h2>Welcome to ByePanda</h2>
  <p>We create engaging, high-quality printable worksheets and digital learning bundles designed to help young minds learn, play, and grow. Our goal is to give parents a reliable, affordable alternative to endless screen time.</p>

  <h3>Our Story</h3>
  <p>ByePanda was built around a familiar challenge faced by families everywhere: finding productive, screen-free activities that keep children engaged without spending a fortune on single-use workbooks.</p>

  <h3>What We Offer</h3>
  <p>We provide comprehensive digital activity bundles and printable worksheets covering early learning milestones from ages 2 to 7—tracing, letters, numbers, coloring, mazes, patterns, and early math.</p>

  <p>Thank you for choosing ByePanda to be part of your child&apos;s learning journey.</p>
</div>
  </div>
</div>

<div id="modal-contact-us" className={`policy-modal ${activeModal === "modal-contact-us" ? "active" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setActiveModal(null); }}>
  <div className="policy-modal-card">
    <button type="button" className="policy-modal-close" onClick={() => setActiveModal(null)} aria-label="Close modal">&times;</button>
    <div className="kids-kosha-contact">
  <h2>Get in Touch</h2>
  <p>Have a question about your order or digital download? Email is the fastest way to reach our support team, and we aim to reply within one business day.</p>

  <div className="contact-details-box">
    <h3>Contact Details</h3>
    <ul>
      <li><strong>Store Name:</strong> ByePanda</li>
      <li><strong>Email:</strong> <a href="mailto:support@byepanda.com" style={{ color: "#2980b9", textDecoration: "none" }}>support@byepanda.com</a></li>
    </ul>
  </div>

  <div className="help-section">
    <h3>Order and Download Help</h3>
    <p>If you paid and did not see your download page or confirmation email, please email us with your <strong>Dodo Payments payment ID</strong> or the email address used at checkout and we will resend your files right away.</p>
  </div>
</div>
  </div>
</div>

<div id="modal-terms" className={`policy-modal ${activeModal === "modal-terms" ? "active" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setActiveModal(null); }}>
  <div className="policy-modal-card">
    <button type="button" className="policy-modal-close" onClick={() => setActiveModal(null)} aria-label="Close modal">&times;</button>
    <div className="kids-kosha-policy">
  <h2>Terms &amp; Conditions</h2>
  <p>Welcome to ByePanda (byepanda.com). By purchasing our digital products, you agree to our Terms of Service available at <a href="/terms-of-service">/terms-of-service</a>.</p>
  <p>All prices are listed in US Dollars (USD) and processed securely via Dodo Payments. Digital goods are licensed for personal, household, or single-classroom use only.</p>
</div>
  </div>
</div>

<div id="modal-digital-delivery" className={`policy-modal ${activeModal === "modal-digital-delivery" ? "active" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setActiveModal(null); }}>
  <div className="policy-modal-card">
    <button type="button" className="policy-modal-close" onClick={() => setActiveModal(null)} aria-label="Close modal">&times;</button>
    <div className="kids-kosha-policy">
  <h2>Digital Delivery Policy</h2>
  <p>All products on ByePanda are 100% digital PDFs delivered electronically with zero shipping fees. Upon successful payment via Dodo Payments, your download unlocks immediately on screen and is emailed to the address entered at checkout.</p>
  <p>Need help? Contact <a href="mailto:support@byepanda.com">support@byepanda.com</a>.</p>
</div>
  </div>
</div>

<div id="modal-refund" className={`policy-modal ${activeModal === "modal-refund" ? "active" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setActiveModal(null); }}>
  <div className="policy-modal-card">
    <button type="button" className="policy-modal-close" onClick={() => setActiveModal(null)} aria-label="Close modal">&times;</button>
    <div className="kids-kosha-policy">
  <h2>Cancellation and Refund Policy</h2>
  <p>Because our printable bundles are instant digital downloads, orders cannot be cancelled once delivered. If you experience a corrupted file, non-delivery, or duplicate charge, email <a href="mailto:support@byepanda.com">support@byepanda.com</a> within 7 days and we will resolve it or refund to your original payment method. See <a href="/refund-policy">/refund-policy</a>.</p>
</div>
  </div>
</div>

<div id="modal-disclaimer" className={`policy-modal ${activeModal === "modal-disclaimer" ? "active" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setActiveModal(null); }}>
  <div className="policy-modal-card">
    <button type="button" className="policy-modal-close" onClick={() => setActiveModal(null)} aria-label="Close modal">&times;</button>
    <div className="kids-kosha-policy">
  <h2>Legal Disclaimer</h2>
  <p>Printable worksheets and digital materials provided by ByePanda are for supplemental educational and recreational home use only.</p>
</div>
  </div>
</div>

    </div>
  );
}
