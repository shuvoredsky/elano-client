# Task 9 of 10 Report: Orders, Public Tracking, Notifications + Lazy Realtime & CMS Static Pages (`diano-client`)

**Date:** 2026-12-19  
**Branch:** `main` (`origin = https://github.com/shuvoredsky/elano-client`)  
**Scope:** Order history & detail, timeline, cancel, PDF invoice download, returns, public order tracking, notifications + lightweight header bell + lazy Socket.IO, and SSR CMS static pages. (`diano-server` and `diano-admin` untouched.)

---

## 1. Pre-Flight Push Check & Task 8 Live Gap Status

1. **GitHub push verified (Decision 1):**
   - `git fetch origin && git status -sb && git log origin/main --oneline -3` confirmed Task 8 commit `c2611ab` was already on `origin/main` with a clean working tree (`## main...origin/main`).
   - Cause of the earlier `"Exited with code 1"` log in Task 8: the first push ran inside the network-isolated sandbox; the unsandboxed retry succeeded immediately.
2. **Task 8 Live Gap Re-Check (Decision 2 & 3):**
   - Re-inspected `../diano-server/src/modules/checkout/checkout.controller.ts:67,86`, `checkout.service.ts:60-82`, and `orders.repository.ts:350-352`: **`POST /orders` is still unfixed in `diano-server`** (`orders.repository.ts:350` still queries `where: { id: input.checkoutSessionId }`, while no checkout endpoint ever exposes `session.id` CUID — only `session.sessionId` 32-char hex).
   - **What moved from mocked to live:** Nothing in `POST /orders` could move to live because `diano-server` has not been patched yet; documented with file:line evidence in the `docs/reports/08-task-report.md` Addendum (`e225dcc`).
   - **SSLCOMMERZ env check (no secrets printed):** `SSLCOMMERZ_IS_LIVE === 'false'` is `true`, `SSLCOMMERZ_STORE_ID` is present, but does not contain `test`/`sandbox`/`box` — per Decision 3, no live gateway call was attempted.

---

## 2. Commits Pushed (`main`)

| Section | Commit | Message | Key Files |
| :--- | :--- | :--- | :--- |
| Section 1a | `e225dcc` | `docs(checkout): add live verification addendum` | `docs/reports/08-task-report.md` |
| Section 1b | `3051670` | `docs(orders): add task 9 backend contract notes` | `docs/reports/09-orders-contract.md` |
| Section 2 | `b8dae0f` | `feat(orders): add order history page` | `src/features/orders/{types,parsers,api,hooks,orders.test}.ts`, `orders-list-client.tsx`, `src/app/(account)/account/orders/page.tsx`, `account-shell.tsx`, `auth/hooks.ts` |
| Section 3 | `a853323` | `feat(orders): add order detail, timeline, cancel and invoice` | `src/features/orders/components/order-detail-client.tsx`, `src/app/(account)/account/orders/[id]/page.tsx`, `confirm-dialog.tsx` |
| Section 4 | `923a732` | `feat(orders): add return requests` | `src/features/orders/components/order-returns-section.tsx` |
| Section 5 | `fdcdef5` | `feat(orders): add public order tracking` | `src/features/orders/components/track-order-client.tsx`, `track-order.test.tsx`, `src/app/(public)/track-order/page.tsx`, `api/proxy/[...path]/route.ts`, `order-confirmation-client.tsx` |
| Section 6 | `e128a3a` | `feat(notifications): add notifications page, header bell and lazy realtime` | `src/features/notifications/*`, `src/lib/realtime/use-customer-realtime.ts`, `src/app/(account)/account/notifications/page.tsx`, `header-actions.tsx` |
| Section 7 | `2c1a884` | `feat(cms): add dynamic static pages with sanitized block rendering` | `src/features/cms/*`, `src/app/(public)/pages/[slug]/page.tsx`, `footer.tsx`, `register/page.tsx`, `checkout/page.tsx` |
| Section 8 | *(this commit)* | `docs(orders): add task 9 report, screenshots and live E2E fixes` | `docs/reports/09-task-report.md`, `docs/reports/screenshots/09/*`, `.env.example` |

---

## 3. Real Response Shapes, OpenAPI Differences & What Does NOT Exist

Full verified contract in `docs/reports/09-orders-contract.md`:
- **Notifications envelope difference:** `GET /api/v1/notifications` returns top-level `pagination: { page, limit, total, unreadCount, totalPages }` alongside `data` (not nested under `meta`). No dedicated `/unread-count` endpoint exists; header bell uses `GET /api/proxy/notifications?page=1&limit=1`.
- **CMS pages field difference:** `GET /api/v1/public/pages/:slug` returns the block array as `content` (not `blocks`). Supported types: `heading`, `richText`, `image`, `list`, `faq`, `cta`, `banner-ref` (skipped safely along with any unknown types).
- **What does NOT exist in `diano-server`:**
  - Customer status filter on `GET /orders` (only `page` & `limit`).
  - Public timeline array or email lookup on `POST /orders/track` (requires `orderNumber` + BD `phone`; returns `orderNumber`, `status`, `placedAt`, `itemCount`, `totalAmount`, `shippingDistrict`).
  - Dedicated `GET /notifications/unread-count` endpoint.
  - Public `GET /public/banners/:id` for `banner-ref` CMS blocks.
- **What DOES exist (and was built):** Customer returns (`GET /reasons`, `POST /orders/:id/returns`, `GET /orders/returns/my`), PDF invoice streaming (`GET /orders/:id/invoice`), customer cancellation (`POST /orders/:id/cancel` for `PENDING` + `COD`), Socket.IO (`order:status`, `payment:status`, `notification:new`), and published CMS pages (`about-us` currently published in live DB).

---

## 4. Live vs Mocked / Unit-Tested Matrix

| Feature / Scenario | Status | Method & Notes |
| :--- | :--- | :--- |
| `/account/orders` list, account nav `"Orders"`, empty state, logout cleanup | **Verified Live** | Playwright against `diano-server` + `next start` |
| `/account/orders/[id]` unknown/foreign ID -> `notFound()` | **Verified Live** | Verified `/account/orders/unknown-order-id-999` shows 404 UI |
| Order detail with real order, timeline, cancel (`PENDING`+`COD`), PDF invoice download, returns | **Unit-tested (blocked live by `POST /orders` 404 bug)** | Parsers, eligibility rules, and invoice binary passthrough verified in `orders.test.ts` and `/api/proxy` route; requires `diano-server` `orders.repository.ts:350` fix to create real test orders |
| `/track-order` invalid lookup, clean URL, zero Web Storage | **Verified Live** | Playwright against `diano-server`; neutral 404 & 429 retry-after + valid result also verified in `track-order.test.tsx` |
| Header notification bell hidden for guests, visible for logged-in users | **Verified Live** | Verified `guestBellHidden: true`, `authBellVisible: true` |
| `/account/notifications` empty state + account nav `"Notifications"` | **Verified Live** | Playwright against `diano-server` |
| Socket.IO absent from public route chunks & 0 socket requests on public routes | **Verified Live** | Verified `socketIoAbsentFromPublicRoutes: true` on `/`, `/products`, `/track-order`, `/pages/about-us` and `0` `/socket.io` requests on public routes |
| Socket.IO live event delivery (`order:status` / `notification:new`) | **Config-gated in prod build** | `useCustomerRealtime` connects when `NEXT_PUBLIC_SOCKET_URL` is set (added to `.env.example`); live status trigger requires an existing order + admin status update |
| CMS `/pages/about-us` (published in live DB) | **Verified Live** | HTTP 200, `0px` overflow, `0` axe violations at 360 & 1440; XSS `<script>`/`onerror` sanitization & unknown block skipping verified in `cms-block-renderer.test.tsx` |
| Conditional Legal Links (`terms`, `privacy-policy`) on Register/Checkout | **Verified Live (skipped safely)** | Only `about-us` is currently published in Admin, so legal line is cleanly omitted until `terms` / `privacy-policy` are published |

---

## 5. Quality Gates & First Load JS vs Decision 11 Budgets

- **`npm run typecheck`:** Pass (0 errors)
- **`npm run lint`:** Pass (0 errors, 0 warnings)
- **`npm test` (Vitest):** Pass — **18 test files, 64 tests** (+9 new tests: `orders.test.ts`, `track-order.test.tsx`, `cms-block-renderer.test.tsx`)
- **`npm run build`:** Pass (23 routes compiled cleanly)

### First Load JS (Standardized `<script src="/_next/static/...">` Gzipped)

| Route | Budget (Decision 11) | Measured (KB) | Chunks | Budget Status |
| :--- | :--- | ---: | ---: | :--- |
| `/` | No new eager chunks | **247.6** | 16 | Pass (+0.5 KB for tiny header bell; `socket.io-client` absent) |
| `/products` | No new eager chunks | **232.0** | 15 | Pass (+0.5 KB; `socket.io-client` absent) |
| `/pages/about-us` | `~232 KB` | **228.5** | 15 | **Pass (-3.5 KB under budget; pure SSR)** |
| `/account/orders` | `<= 300 KB` | **283.0** | 18 | **Pass (-17.0 KB under budget)** |
| `/account/orders/[id]` | `<= 300 KB` | **283.0** | 18 | **Pass (-17.0 KB under budget; returns & Socket.IO lazy)** |
| `/account/notifications` | `<= 300 KB` | **283.0** | 18 | **Pass (-17.0 KB under budget; Socket.IO lazy)** |
| `/checkout` | *(deferred to Task 10)* | **301.1** | 19 | Unchanged (`-0.1 KB`) |
| `/track-order` | `<= 283 KB` | **302.0** | 20 | **Missed (+19.0 KB over 283 KB)** — pulls `StorefrontShell` + RHF + Zod + `date-fns-tz` on one public route. Candidate for Task 10 bundle optimization (e.g. drop `zod` / `date-fns-tz` on `/track-order` in favor of lightweight validation + `Intl.DateTimeFormat`). |

---

## 6. Responsive Layout, Accessibility & Screenshots

All 10 captures saved in `docs/reports/screenshots/09/` passed with **`0px` horizontal overflow**, **`0` serious/critical axe violations**, **`0` page errors**, and **`0` keys in `localStorage`/`sessionStorage`**:
- `track-order-1440-light.png`, `track-order-1440-dark.png`, `track-order-360-light.png`
- `cms-page-1440-light.png`, `cms-page-360-light.png`
- `orders-list-1440-light.png`, `orders-list-768-light.png`, `orders-list-360-light.png`
- `notifications-1440-light.png`, `notifications-360-light.png`

---

## 7. Open Questions Before Task 10 (Hardening, Perf, CSP, SEO, E2E, Docs)

1. **`diano-server` `POST /orders` fix:** Once you patch `orders.repository.ts:350` (`OR: [{ id }, { sessionId }]`), should Task 10 include a full live Playwright E2E covering checkout -> COD order -> order detail -> invoice PDF -> cancel?
2. **CMS pages to publish in Admin:** Currently only `about-us` is published. Please publish `privacy-policy`, `terms`, `return-policy`, and `shipping-policy` in `diano-admin` if you want them in the footer, sitemap, and Register/Checkout legal notice lines.
3. **Production Socket.IO URL & CSP `connect-src`:** In Task 10 strict CSP, what production origin(s) should be allowlisted in `connect-src` for `NEXT_PUBLIC_SOCKET_URL` (e.g. `https://api.diano.com.bd` + `wss://api.diano.com.bd`)?
