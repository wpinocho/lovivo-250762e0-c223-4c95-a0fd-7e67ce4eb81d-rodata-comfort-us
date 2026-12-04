# Rodata.mx US Store — Plan

## 1. Brand & Context
- **Product**: Rodata One — premium motorcycle lumbar support belt ($59 USD, compare-at $75/$79)
- **Landed cost**: **$10 USD/unit** (owner-confirmed 2026-09-04) → ~83% gross margin.
- **Market**: US riders (cloned from rodata.mx Mexico store)
- **Voice**: Premium, no-BS, rider-to-rider. Dark brand aesthetic.
- **Store ID**: 250762e0-c223-4c95-a0fd-7e67ce4eb81d · Live: getrodata.com
- **LANGUAGE: ENGLISH** — all storefront strings in English, even when owner writes specs in Spanish/Mexican terms. Adapt MX concepts (colonia → Apt/suite, referencias → Delivery notes, +52 → US 10-digit). **No WhatsApp in US**: show a plain number to TEXT (sms:) instead.
- **Traffic (2026-08-12)**: ~87% mobile, ~75% Meta. Single-product store.
- **CANONICAL SOCIAL PROOF**: 1,000+ riders · 127 verified reviews · 4.9★. Never add a 4th number.
- **OWNER PREFERENCES** (do not re-propose the "no"s):
  - Arrival date in CHECKOUT only. No FAQ accordion in checkout. No on-site surveys.
  - Avoid stacking cards; compact strips > tall cards. Research before UX pattern changes.
  - Separate "diagnosed" vs "fixed". Upsells quiet, 1 unit default, show 2nd-unit price, no "free exchange".
  - Technical on tracking: small auditable diffs + tests. Never filter Meta events by source.
  - When asked to build a feature: DO NOT touch Checkout, PayPal, Stripe, prices, totals or payment flow unless explicitly asked.

## 2. Design System
- Colors: brand-amber #C98B2E, carbon #111315, graphite #1D2125, offwhite #F5F7F8, smoke, steel #5E6670. Fonts: Sora / Inter.
- THEME LIGHT by default; PDP + Checkout hardcoded DARK. ThankYou / ConfirmDelivery use light shadcn tokens (card, muted, destructive, primary).
- `text-brand-steel` ≤11px on dark too dim → `text-brand-smoke`. Badge ladder quiet/loud amber.

## 3. Active Plan — 🟢 Delivery-contact confirmation shipped (2026-12-04)
### A. Post-purchase delivery confirmation (2026-12-04)
- Server: `order-update-contact` ({checkout_token, phone?, shipping_address?, confirm, source}) → 200 {ok, order} / 409 {locked} / 400 {error, message}. `order-get` returns contact_phone + contact_confirmed_at.
- Client: `src/lib/phoneQuality.ts` (strips 1/52/521 prefix ONLY when >10 digits, so US 520 area code is safe), `src/lib/order-contact.ts` (uses `callEdgeOnce` — single POST, reads body on 4xx; never sends phone inside address), `src/components/ConfirmDeliveryCard.tsx`, `src/pages/ConfirmDelivery.tsx` at `/order/confirm` + alias `/pedido/confirmar`.
- ThankYou: `persist()` writes `completed_order_<orderId>` so reload works; card on top if phone fake at load, else inside Delivery Information. checkout_token recovered from `checkout:<STORE_ID>` snapshot only if order_id matches.
- Locked message uses store's WhatsApp social link digits as an SMS number if present, else "reply to your confirmation email".
### B. Meta event_id fix (2026-09-26) — tests written, owner must run.
### C. Google Pay CALLBACK_TIMED_OUT — NOT FIXED, only instrumented.

## 4. Recent Changes
- 2026-12-04: **DELIVERY CONTACT CONFIRMATION** — new phoneQuality.ts (+test), order-contact.ts, ConfirmDeliveryCard.tsx, ConfirmDelivery.tsx; ThankYou persist/onSaved/placement; App routes `/order/confirm`, `/pedido/confirmar`. Side effect: 3DS-redirect Purchase in ThankYou now reads the persisted order (real value instead of 0) — guard unchanged.
- 2026-09-26: META EVENT_ID DEDUP FIX — random UUID for ViewContent/ATC/Search; IC uses order_id only; Purchase unchanged; tracking-utils.test.ts A–H.
- 2026-09-04: 2-PACK offer framing v2 + AOV lever (volume rule d30f69a4…, ProductPackSelector).
- 2026-08-13: PayPal instrumented + `/pending-payment/:id` routing fix; Google Pay diagnosis.
- 2026-08-12: Checkout CRO pack v1–v1.2; delivery window 5–7 days; checkout-tracking.ts.
- 2026-07-03: OrderTrackUI fixed. 2026-06-24: Order Tracking page.
- 2026-06-26: PayPal trackPurchase on capture; PageView de-dup.
- 2026-06-15: Attribution fix (fbclid/fbc/fbp/UTMs).

## 5. Image Inventory
- Hero feature: `...message-images/f67d4ec0.../1779817823430-uv5gvuf1tv.webp?width=1000&quality=75`
- Hero: `...message-images/0f3c776b.../1775772513540-16g7elmcuii.webp?width=1400&quality=80`
- Reviews: `...product-images/cdddcb57.../review-[1-5].webp`; Avatars `/avatar-{j,m,r}.webp`
- Product images (6): `product-images/products/{ikd1slcjslh,kq3m6oa30qp,4ui0bi0f6nt,0aesq7u46qs4,b5mg4lv2qbf,2l8h0ww9eb5}.webp`

## 6. Known Issues
- **(2026-12-04) Server phone normalization may assume Mexico (+52)**. Client sends 10 US digits; owner must confirm `order-update-contact` does NOT prefix +52 for this store.
- **(2026-12-04) completed_order from PayPal fallback has no checkout_token** → card won't render in that edge case (only if snapshot lookup also fails).
- (2026-12-04) No WhatsApp/text number configured in store social links → locked message falls back to "reply to confirmation email".
- (2026-09-26) Agent cannot run vitest/tsc — owner runs `npm test` + `npx tsc --noEmit -p tsconfig.app.json`.
- (2026-09-26) CheckoutAdapter InitiateCheckout never passes order_id.
- (2026-09-04) `bogo` rule type likely broken — use `volume`. Wallet + PayPal 2-unit charge unverified. price-rule-utils.ts Spanish labels.
- (2026-08-13) Google Pay CALLBACK_TIMED_OUT not fixed; wallet success lacks `checkout_payment_succeeded`; ProductExpressCheckout hardcoded MX.
- lov-search-files `{a,b}` globs fail; lov-view multi-range returns first only.
- PostHog dashboard filter pinned to old domain. Feature images still Spanish. PDP logic in HeadlessProduct.tsx.

## 7. Pending / Future Sessions
- **P0** Owner E2E test: paid test order with phone 5555555555 → red alert → save mobile → "Yes, it's correct" → "✓ Delivery details confirmed" → reload → not asked again. Also test `/order/confirm?token=…`.
- **P0** Owner: run `npm test` (phoneQuality + tracking-utils) + typecheck.
- **P0** Confirm server phone normalization for US numbers; confirm email link path (`/pedido/confirmar` works, `/order/confirm` preferred for US).
- **P0** Confirm 2-unit $88.50 charge on wallet + PayPal. Pre-create PaymentIntent if Google Pay slow.
- **P1** Add a text/SMS support number to store settings (used by locked message).
- **P1** Pass order_id into trackInitiateCheckout; measure 2-pack attach/AOV; log in cro-log.md.
- **P2** Localize ProductExpressCheckout to US; English feature images.
- **Owner said no**: arrival date on PDP, FAQ accordion in checkout, surveys, "free exchange", filtering Meta by source.