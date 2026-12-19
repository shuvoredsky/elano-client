# Architecture (`diano-client`)

## 1. Layers & Data Flow
- **SSR / ISR Public Routes (`(public)`):** Call `diano-server` directly from Server Components via `src/lib/api/server-fetch.ts` (`API_BASE_URL`, never through `/api/proxy`) with `next: { revalidate, tags }` for fast caching and SEO.
- **Interactive / Private Routes (`(shop)`, `(checkout)`, `(account)`, `(auth)`):** Call same-origin Next.js BFF routes (`/api/auth/[...action]` and `/api/proxy/[...path]`) using native `fetch` + TanStack Query.
- **Zero Client Money Math:** All prices, subtotals, discounts, shipping fees, taxes, and grand totals are rendered strictly from server-provided Decimal strings via `src/lib/money/index.ts` (`formatBDT`, `isZeroMoney`, `compareMoneyStrings` for display only).
- **Timezone:** All dates and countdowns use `Asia/Dhaka` via native `Intl.DateTimeFormat` (`src/lib/date/index.ts`, zero `date-fns` client bundle cost).

## 2. Authentication & Cookie Model
- **Access Token:** Held strictly in memory (`src/lib/api/token-store.ts` + `useAuthStore`). Never persisted to `localStorage`, `sessionStorage`, or URL params.
- **Refresh Cookie (`diano_refresh_token`):** Relayed by `/api/auth/[...action]` as `HttpOnly; SameSite=Lax; Path=/api/auth` (`Secure` in production). Browser JS cannot read it.
- **Presence Cookie (`diano_has_session`):** Non-sensitive UX hint (`1`) read by `src/proxy.ts` to redirect unauthenticated `/account/*` visitors to `/login?returnTo=...` before rendering. Never trusted as proof of authorization.
- **Guest Cookies (`diano_cart_token`, `diano_checkout_secret`):** Relayed by `/api/proxy/[...path]` as `HttpOnly; SameSite=Lax; Path=/api/proxy`. Server-side BFF strips any client-spoofed `guestSecretToken` / `guestToken` and injects them from the HttpOnly cookies on `POST /orders`, `POST /cart/merge`, and `POST /payments/initiate`.
- **Logout Cleanup:** `clearUserScopedQueries()` removes `cart`, `wishlist`, `account`, `orders`, `notifications`, and `auth` TanStack Query caches and disconnects any active Socket.IO connection.

## 3. Payment Truth Model
- Supported methods: **COD** and **SSLCOMMERZ** only.
- `POST /orders` uses a stable UUID `Idempotency-Key` per checkout fingerprint (reused on network retry, rotated when inputs change or after confirmation) plus `navigator.locks` cross-tab submit guard.
- `/payment/result` **never trusts `?status=` query params** — it calls `GET /api/proxy/payments/:orderId/status` directly with bounded polling (max 6 × 3s) for `PENDING`/`PROCESSING`.

## 4. Realtime Model
- `socket.io-client` is dynamically imported ONLY inside `useCustomerRealtime` (`src/lib/realtime/use-customer-realtime.ts`), mounted strictly on `/account/orders/[id]` and `/account/notifications`.
- Authenticates via Socket.IO `auth: { token }` handshake (in-memory JWT), re-auths at most once on token expiry, dedupes event IDs, and **invalidates React Query to refetch truth from the server** (never trusts socket payloads for money or final status).
- Header notification bell uses a throttled (60s + focus) `GET /api/proxy/notifications?page=1&limit=1` fetch for authenticated users only.

## 5. CMS Rendering
- `/pages/[slug]` is a pure Server Component with ISR (`revalidate = 300`).
- `CmsBlockRenderer` sanitizes all `richText` HTML via `isomorphic-dompurify`, validates URLs via `safeHref`/`safeImageSrc`, and safely skips unknown block types.

## 6. Error Handling & Performance Rules
- Central `ApiError` class (`src/lib/api/api-error-class.ts`) and user-friendly mapper (`src/lib/errors/`), `QueryErrorState` + Retry, route-level `error.tsx` & `global-error.tsx`, `notFound()` for missing/foreign resources.
- Toasts (`sonner` via lazy `import('@/lib/notify')`) fire on user-initiated actions only, deduplicated by toast ID.
- Heavy/below-fold widgets (`MiniCartDrawer`, `HeroCarouselEmbla`, `OrderReturnsSection`, `LazyReviewsSection`, `PriceFilterForm`) load via `next/dynamic`.
