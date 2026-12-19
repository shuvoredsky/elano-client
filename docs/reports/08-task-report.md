# Task 8 of 10 Report: Checkout & Payment (`diano-client`)

**Date:** 2026-12-19  
**Branch:** `main` (`origin = https://github.com/shuvoredsky/elano-client`)  
**Scope:** Single-page checkout, shipping methods, checkout coupon, COD + SSLCOMMERZ, idempotent order placement, server-verified payment result & confirmation pages, edge-case hardening, and live E2E verification. (`diano-server` and `diano-admin` untouched.)

---

## 1. Commits Landed in Task 8

| Section | Commit | Message |
| :--- | :--- | :--- |
| Section 1 | `9a1740a` | `docs(checkout): add checkout backend contract notes` |
| Section 2 | `f8f3dad` | `feat(checkout): add checkout session, shipping, coupon and order data layer` |
| Section 3 | `fb8f73b` | `feat(checkout): add single-page checkout with shipping and coupon` |
| Section 4 | `32daee7` | `feat(payment): add COD and SSLCOMMERZ flows with server-verified result pages` |
| Section 5 | `66e62fb` | `fix(checkout): handle retries, expiry and cart/price drift edge cases` |
| Section 6 | *(this commit)* | `docs(checkout): add task 8 report, screenshots and live E2E fixes` |

---

## 2. Backend Discovery, Real Shapes & Critical Backend Bug Found

Full contract discovery is documented in `docs/reports/08-checkout-contract.md`.

### Key OpenAPI vs Real Server Findings
1. **Shipping methods (`GET /api/v1/shipping/methods`):** Live DB returns zone-filtered methods based on `district` (`STD-DHK` Inside Dhaka `৳60.00` for `Dhaka`, `STD-OUT` Outside Dhaka `৳120.00` for outside-Dhaka districts such as `Chattogram`).
2. **Checkout step PATCH schemas:** All four endpoints (`customer-info`, `shipping-info`, `delivery-method`, `payment-method`) use Zod `.strict()` and reject unknown keys.
3. **Guest payment initiation (`POST /api/v1/payments/initiate`):** `diano-server/src/modules/payments/payments.service.ts:53-56` validates `dto.guestToken` in the JSON body for guests. Updated `/api/proxy/[...path]/route.ts` to strip any client-supplied `guestToken` and inject it server-side from the HttpOnly `diano_checkout_secret` cookie.
4. **SSLCOMMERZ credentials check (names/presence only, no values printed):** `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, and `SSLCOMMERZ_IS_LIVE` are all **SET (non-empty)** in `../diano-server/.env`.

### Critical `diano-server` Bug Found During Live E2E (Blocks Live `POST /orders`)
While running the live guest COD checkout E2E against `diano-server`, all 4 `PATCH /checkout/sessions/:sessionId/*` calls returned `200 OK`, and `POST /api/proxy/orders` (with valid `Idempotency-Key` and server-injected `guestSecretToken`) returned **`404 Checkout session not found`**.

Root cause verified directly in `../diano-server` (read-only):
- **`diano-server/src/modules/checkout/checkout.service.ts:60-61`**: `formatSessionSummary(session)` returns ONLY `sessionId: session.sessionId` (the 32-char random hex token) and **never returns** `session.id` (the Prisma CUID primary key).
- **`diano-server/src/modules/orders/orders.repository.ts:350-356`**: `createOrderInTransaction` queries:
  ```ts
  const session = await prisma.checkoutSession.findUnique({
    where: { id: input.checkoutSessionId },
  });
  ```
  Because it queries `where: { id }` instead of `sessionId`, **every storefront `POST /api/v1/orders` call using the returned `sessionId` fails with 404**.

**Recommended 1-line backend fix (for `diano-server`):**
In `orders.repository.ts:350`, look up by either `id` or `sessionId`:
```ts
const session = await prisma.checkoutSession.findFirst({
  where: { OR: [{ id: input.checkoutSessionId }, { sessionId: input.checkoutSessionId }] },
});
```
*(Per rules, `diano-server` was NOT modified in this task.)*

---

## 3. Live vs Mocked Verification Matrix

| Scenario | Status | Method & Evidence |
| :--- | :--- | :--- |
| Guest `/checkout` bootstrap (`POST /cart/validate` -> `POST /checkout/sessions`) | **Verified Live** | Playwright against `diano-server` + `next start` |
| Compact `"Have an account? Sign in"` (`/login?returnTo=%2Fcheckout`) | **Verified Live** | Verified href & full guest-cart merge -> return to `/checkout` |
| Dynamic shipping methods from DB (`STD-DHK` Inside Dhaka vs `STD-OUT` Outside Dhaka) & server total recalculation | **Verified Live** | Switched `district` `Dhaka` <-> `Chattogram` and confirmed server totals updated with zero client math |
| Invalid coupon inline error (`POST /checkout/sessions/:id/coupon`) | **Verified Live** | `INVALID999` returned `"Invalid or non-existent coupon code"` inline in `role="alert"` |
| Valid coupon apply/remove | **Mocked / Unit** | No active coupon code was pre-shared in env; schema & hooks covered in `checkout.test.ts` |
| Logged-in default `SHIPPING` address pre-selection (`useCustomerAddresses`) | **Verified Live** | Registered fresh user, added default `SHIPPING` address (`Flat 4B, Road 12, Banani`), verified `Saved Addresses` picker pre-selected it on `/checkout` |
| 4 checkout step `PATCH` endpoints (`customer-info`, `shipping-info`, `delivery-method`, `payment-method`) | **Verified Live** | All returned `200 OK` on Place Order click |
| `POST /orders` (COD & SSLCOMMERZ) + Idempotency replay + `POST /payments/initiate` | **Blocked Live by `diano-server` bug above; Unit-tested** | Verified client sends `Idempotency-Key` & proxy injects `guestSecretToken`/`guestToken`; `IdempotencyKeyManager` retry/edit/reset & error classification tested in `checkout.test.ts` & `checkout-edge-cases.test.tsx` |
| `/checkout/confirmation` shows order number + `"Continue Shopping"` ONLY (no Task 9 links) | **Verified Live (UI) + Unit** | `confirmationLinks: ["/products"]`, 0 axe violations |
| `/payment/result` ignores tampered `?status=success` and trusts `GET /payments/:orderId/status` only | **Verified Live (UI) + Unit** | Live tampered URL did NOT show `"Payment Confirmed"`; `checkout-edge-cases.test.tsx` proves `FAILED`, `PENDING`, and `PAID` server states override tampered query params |
| Security: zero tokens/PII in Web Storage; `HttpOnly` cookie scoping | **Verified Live** | `localStorage: []`, `sessionStorage: []`; `diano_checkout_secret` & `diano_cart_token` (`HttpOnly; Path=/api/proxy`); `diano_refresh_token` (`HttpOnly; Path=/api/auth`) |

---

## 4. Quality Gates & Standardized Bundle Report

- **`npm run typecheck`:** Pass (0 errors)
- **`npm run lint`:** Pass (0 errors, 0 warnings)
- **`npm test` (Vitest):** Pass — **15 test files, 55 tests** (including 13 new checkout/payment unit & component tests)
- **`npm run build`:** Pass (20 routes compiled cleanly)

### First Load JS (Standardized Method: Rendered HTML `<script src="/_next/static/...">` Gzipped)

| Route | Task 7 (KB) | Task 8 (KB) | Chunks | Notes |
| :--- | ---: | ---: | ---: | :--- |
| `/` | 247.7 | **247.1** | 15 | Zero checkout spillover onto Home |
| `/products` | 232.1 | **231.5** | 14 | Zero checkout spillover onto Catalog |
| `/cart` | 234.5 | **234.4** | 14 | Unchanged |
| `/login` | 283.3 | **283.1** | 17 | Baseline reference for `/checkout` |
| `/checkout` | — | **301.2** | 18 | `+18.1 KB` over `/login` (target `~+15 KB` / `~298 KB`); bundles single-page RHF + Zod + cart + saved addresses + shipping + coupon + payment without pulling `axios` |
| `/checkout/confirmation` | — | **222.2** | 13 | Distraction-free `(checkout)` layout |
| `/payment/result` | — | **266.3** | 16 | Uses `StorefrontShell` for post-payment browsing |

#### Explanation: Framework Floor `~169 KB` (Task 5/6) vs `154.8 KB` (Task 7)
In Tasks 5–6, `~169 KB` was an approximation summing `build-manifest.json` `rootMainFiles` plus shared runtime chunks before separating app-level shell code. In Task 7's per-chunk audit of rendered HTML `<script>` tags on `/`, the pure framework floor was measured directly as `react-dom` (`72.0 KB`) + Next.js App Router runtime chunks (`44.1 KB` + `38.7 KB`) = **`154.8 KB`**, with the remaining `~14.3 KB` belonging to our root shell/theme bootstrap rather than Next.js itself.

---

## 5. Live E2E Fixes Made in Section 6

1. **Removed nested `<main>` / double header on `/checkout`:** Moved `src/app/(shop)/checkout` to `src/app/(checkout)/checkout` and removed the duplicate `<Providers>` wrapper so `/checkout` and `/checkout/confirmation` render a single `<main id="main-content">`, a single distraction-free `CheckoutHeader`, and share the root `QueryClient` (also reducing `/checkout` by `2.7 KB` and `/checkout/confirmation` by `8.3 KB`).
2. **Dark-mode destructive text contrast:** Added `dark:text-red-300` to inline error alerts (`checkout-summary.tsx`, `checkout-page-client.tsx`, `payment-result-client.tsx`) so dark-mode axe dropped from 1 contrast violation to **0 serious/critical violations**.

---

## 6. Responsive Layout, Accessibility & Screenshots

All screenshots saved under `docs/reports/screenshots/08/`:
- `checkout-1440-light.png` — `0px` overflow, `0` serious/critical axe violations
- `checkout-1440-dark.png` — `0px` overflow, `0` serious/critical axe violations
- `checkout-768-light.png` — `0px` overflow, `0` serious/critical axe violations
- `checkout-360-light.png` — `0px` overflow, `0` serious/critical axe violations
- `confirmation-1440-light.png` — `0px` overflow, `0` serious/critical axe violations
- `payment-result-1440-light.png` — `0px` overflow, `0` serious/critical axe violations

### Reference Image Alignment (`ÉLANORA Checkout`)
- Matched the distraction-free checkout header (`Back to Cart | DIANO | Secure Checkout`), two-column desktop split with sticky `Order Summary` card, mobile collapsible summary accordion, inline promo code box, and clean radio cards for delivery and payment (COD + SSLCOMMERZ only).
- Omitted unbacked elements per audit & decisions: no card/wallet input forms, no BD district dropdown (free-text), and no Task 9 order-history links on confirmation/result pages.

---

## 7. Open Questions Before Task 9 (Orders, Tracking, Returns & Invoice)

1. **Fix `diano-server` `POST /orders` session lookup first:** Before live-testing order history/tracking in Task 9, please confirm whether you want `orders.repository.ts:350` updated in `diano-server` so `POST /orders` matches `{ OR: [{ id }, { sessionId }] }` (and we can then re-verify live COD + SSLCOMMERZ sandbox end-to-end).
2. **Public `/track-order` vs `/account/orders`:** Confirm whether `/track-order` should remain publicly accessible via order number + phone/email (`POST /orders/track`) alongside authenticated `/account/orders` + `/account/orders/[id]`.
3. **Socket.IO live order updates:** Confirm whether Task 9 should wire lazy `socket.io-client` only on `/account/orders/[id]` for live status updates.

---

## Addendum: Live Verification Re-Check (Task 9 Section 1, 2026-12-19)

1. **GitHub push verified:** `git fetch origin && git log origin/main --oneline -3` confirmed `c2611ab` is on `origin/main` with a clean working tree (`## main...origin/main`).
2. **`POST /orders` 404 root cause re-verified (server bug, not client):**
   - Re-inspected `../diano-server/src/modules/checkout/checkout.controller.ts:67,86` (`createSession` and `getSession`) and `checkout.service.ts:60-82` (`formatSessionSummary`): **no checkout endpoint ever returns `session.id` (Prisma CUID)**; they only return `sessionId` (32-char random hex).
   - Re-inspected `../diano-server/src/modules/orders/orders.repository.ts:350-352`: it still queries `prisma.checkoutSession.findUnique({ where: { id: input.checkoutSessionId } })` (not yet fixed in `diano-server`).
   - Therefore, live `POST /orders` (COD placement, idempotency double-submit, post-order cart clear, confirmation with live order number) and live SSLCOMMERZ gateway initiation remain blocked by `diano-server` and stay covered by unit/contract tests until `orders.repository.ts:350` is updated by the owner.
3. **`SSLCOMMERZ_IS_LIVE` & Store ID check (no secrets printed):**
   - `SSLCOMMERZ_IS_LIVE === 'false'` is **`true`** (sandbox mode flag is off for live).
   - `SSLCOMMERZ_STORE_ID` is present, but does not contain `test`/`sandbox`/`box` substring; per Decision 3, no live SSLCOMMERZ gateway call was made without explicit confirmation.

