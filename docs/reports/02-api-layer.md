# DIANO Client — API Layer, BFF & Core Utilities Architecture (`02-api-layer.md`)

## 1. File Map

| Path | Responsibility |
| --- | --- |
| `src/lib/config.ts` | Client-safe Zod-validated public env config (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_NAME`) + `SITE_DEFAULTS` |
| `src/lib/server-config.ts` | `server-only` Zod-validated server env (`API_BASE_URL`) — guaranteed never imported in client bundles |
| `src/lib/money/index.ts` | Decimal-string BDT formatting (`formatBDT`, `isZeroMoney`, `compareMoneyStrings`, Bangla digits, zero float math) |
| `src/lib/date/index.ts` | `Asia/Dhaka` date/time formatting & safe flash-sale `getCountdown` (`date-fns` + `date-fns-tz`) |
| `src/lib/security/index.ts` | `sanitizeHtml` (`isomorphic-dompurify` strict allowlist), `isSafeUrl`, `safeHref`, `safeImageSrc` |
| `src/lib/validation/phone.ts` | Reusable Zod BD phone schemas (`/^(?:\+8801|01)[3-9]\d{8}$/`) |
| `src/lib/bff/helpers.ts` | Shared `server-only` Origin/Sec-Fetch-Site guard, CRLF check, Set-Cookie rewriter, 1 MB body cap |
| `src/app/api/auth/[...action]/route.ts` | Same-origin Auth BFF (`/api/auth/login|register|refresh|logout|logout-all|me|...`) |
| `src/app/api/proxy/[...path]/route.ts` | Same-origin API Proxy (`/api/proxy/*` → `${API_BASE_URL}/api/v1/*`) with guest cookie/token bridging |
| `src/lib/api/token-store.ts` | Pure in-memory access token holder + session-expired listener (no Web Storage) |
| `src/lib/api/api-error.ts` | Typed `ApiError` + `normalizeApiError` matching `diano-server` error shape |
| `src/lib/api/types.ts` | Shared response types wired to generated `src/types/api.d.ts` |
| `src/lib/api/server-fetch.ts` | `server-only` direct SSR/ISR fetcher (`API_BASE_URL/api/v1/*`, `next: { revalidate, tags }`, 7s timeout) |
| `src/lib/api/client.ts` | Browser Axios instance (`/api/proxy`, single-flight 401 refresh + `navigator.locks` multi-tab coordination) |
| `src/stores/auth-store.ts` | Zustand in-memory auth store (NO persist middleware) + silent `restoreSession()` |
| `src/stores/ui-store.ts` | Zustand tiny UI drawer store (`miniCartOpen`, `mobileMenuOpen`) |
| `src/lib/query/{query-client,query-keys,providers}.tsx` | TanStack Query factory (skips 4xx retries), key factory, scoped `Providers` |

---

## 2. Cookie Table (Verified Against `../diano-server`)

| Cookie Name | Upstream Set By (`../diano-server`) | Storefront BFF Re-Set Path | HttpOnly | SameSite | Secure | Purpose |
| --- | --- | --- | --- | --- | --- | --- |
| `diano_refresh_token` | `auth.controller.ts:20,47-53` (`path: /api/v1/auth`, `7d`) | `/api/auth` | `true` | `Lax` | `true` in prod | Refresh token rotation; NEVER exposed to JS or `/api/proxy` |
| `diano_cart_token` | `cart.controller.ts:11,24-30` (`30d`) | `/api/proxy` | `true` | `Lax` | `true` in prod | Guest cart identity; first-party cookie via proxy; raw `x-cart-token` stripped |
| `diano_checkout_secret` | `checkout.controller.ts:13,35-41` (`2h`) | `/api/proxy` | `true` | `Lax` | `true` in prod | Guest checkout & payment status auth; injected server-side into `POST /orders` body & `/payments/*` `x-guest-token` header |

---

## 3. Request Flow Diagrams

### A. Public SSR / ISR Page Request (Zero Proxy Hop)
```
Browser -> Next.js Server Component -> serverFetch('/public/site-config', { revalidate: 300, tags: ['site-config'] })
                                    -> direct HTTP GET ${API_BASE_URL}/api/v1/public/site-config (7s timeout)
                                    -> HTML streamed to Browser
```

### B. Authenticated Browser Call with Single-Flight 401 Refresh
```
Client Component -> apiClient.get('/orders') [Authorization: Bearer <in-memory>]
                 -> /api/proxy/orders -> ${API_BASE_URL}/api/v1/orders
                 <- 401 Unauthorized
                 -> refreshAccessTokenSingleFlight() [navigator.locks('diano-auth-refresh-lock')]
                 -> POST /api/auth/refresh [Cookie: diano_refresh_token]
                 -> ${API_BASE_URL}/api/v1/auth/refresh [Origin + Cookie]
                 <- 200 { data: { accessToken } } + Set-Cookie: diano_refresh_token (Path=/api/auth)
                 -> setAccessToken(newToken) in memory
                 -> retry original /api/proxy/orders once -> 200 OK
```

### C. Guest Checkout & Payment Verification
```
Browser -> POST /api/proxy/checkout/sessions [Cookie: diano_cart_token]
        <- Set-Cookie: diano_checkout_secret (HttpOnly, Path=/api/proxy)

Browser -> POST /api/proxy/orders [Idempotency-Key: <uuid>, Cookie: diano_checkout_secret]
        -> Proxy strips any client guestSecretToken, injects cookie value into JSON body
        -> POST ${API_BASE_URL}/api/v1/orders

Browser -> GET /api/proxy/payments/:orderId/status [Cookie: diano_checkout_secret]
        -> Proxy injects x-guest-token from HttpOnly cookie
        -> GET ${API_BASE_URL}/api/v1/payments/:orderId/status
```

---

## 4. Security Rules
- **No tokens in Web Storage:** Access tokens live strictly in memory (`token-store.ts` / `useAuthStore`); refresh, cart, and checkout secrets live strictly in HttpOnly cookies.
- **Strict Proxy Boundaries:** `/api/proxy/*` blocks `/admin/*`, `/internal/*`, `/users/*`, `/roles/*`, `/permissions/*`, `/inventory/*`, `/suppliers/*`, `/purchase-orders/*`, `/settings/*`, `/banners/*`, `/pages/*`, `/abandoned-checkouts/*`, and path traversal (`..`, `%2e`, `%2f`, `\`) with `404`.
- **CSRF & Header Hygiene:** Mutating BFF requests require same-origin (`Origin` / `Sec-Fetch-Site`), enforce a `1 MB` payload cap (`413`), reject CRLF headers (`400`), strip hop-by-hop headers, and return `Cache-Control: private, no-store`.
- **No Client Payable Math:** Use `formatBDT` for display only; always display server-calculated Decimal totals.

---

## 5. How to Call APIs from Components
- **Server Components (SSR/ISR public data):** Import `serverFetch` from `@/lib/api/server-fetch` with `{ revalidate, tags }`.
- **Client Components (cart, checkout, account, wishlist, reviews):** Use `apiClient` from `@/lib/api/client` inside TanStack Query hooks keyed with `queryKeys` from `@/lib/query/query-keys`.
- **Auth Actions (login, register, logout, refresh):** Call `/api/auth/<action>` directly with `withCredentials: true` and update `useAuthStore`.
