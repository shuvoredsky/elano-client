# Task 2 of 10 — API Layer, BFF & Core Utilities Report (`02-task-report.md`)

**Date:** 2026-12-18  
**Branch:** `main`  
**Remote:** `https://github.com/shuvoredsky/elano-client.git`

---

## 1. Commits Table (1 Section = 1 Commit, All Pushed to `origin/main`)

| Section | Commit Hash | Message | Key Files |
| --- | --- | --- | --- |
| Section 1 | `0acad6d` | `chore(config): add validated env config` | `src/lib/config.ts`, `src/lib/server-config.ts`, `vitest.config.ts`, `package.json` |
| Section 2 | `68ad0c5` | `feat(money): add decimal-safe BDT formatting with tests` | `src/lib/money/index.ts`, `src/lib/money/money.test.ts` |
| Section 3 | `ed3074b` | `feat(date): add Asia/Dhaka date helpers with tests` | `src/lib/date/index.ts`, `src/lib/date/date.test.ts` |
| Section 4 | `340cdb9` | `feat(security): add html sanitizer, safe url and BD phone validation` | `src/lib/security/index.ts`, `src/lib/security/security.test.ts`, `src/lib/validation/phone.ts` |
| Section 5 | `c44a4f4` | `feat(bff): add auth route with HttpOnly refresh cookie handling` | `src/lib/bff/helpers.ts`, `src/app/api/auth/[...action]/route.ts` |
| Section 6 | `015bcec` | `feat(bff): add secure api proxy with guest cookie and token injection` | `src/app/api/proxy/[...path]/route.ts` |
| Section 7 | `c08adcc` | `feat(api): add axios client with single-flight refresh and typed server fetcher` | `src/lib/api/{token-store,api-error,types,server-fetch,client,client.test}.ts` |
| Section 8 | `332932d` | `feat(state): add auth/ui stores and react-query provider` | `src/stores/{auth-store,ui-store}.ts`, `src/lib/query/{query-client,query-keys,providers}.tsx` |
| Section 9 | *(final commit)* | `docs(api): add API layer report and smoke tests` | `docs/reports/02-api-layer.md`, `docs/reports/02-task-report.md` |

---

## 2. Quality Gates Results

- **`npm run typecheck` (`next typegen && tsc --noEmit`):** PASS (`0` errors)
- **`npm run lint` (`eslint .`):** PASS (`0` errors, `0` warnings)
- **`npm test` (Vitest):** **4 test files, 14 passed, 0 failed, 0 skipped** (`money.test.ts`: 4, `date.test.ts`: 3, `security.test.ts`: 4, `client.test.ts`: 3)
- **`npm run build` (`next build`):** PASS (`3.4s` Turbopack compile; `/api/auth/[...action]` and `/api/proxy/[...path]` built as dynamic route handlers)
- **Client Bundle Leakage Check (`.next/static/**/*.js`):** **0 matches** for `API_BASE_URL` or `localhost:5000`.

---

## 3. Backend Reality Confirmed from `../diano-server`

Every cookie name & attribute was verified directly from `../diano-server/src/modules/*`:
- **Refresh Cookie:** Exact name is **`diano_refresh_token`** (`auth.controller.ts:20,47-53`: `httpOnly: true`, `secure: isProd`, `sameSite: isProd ? 'none' : 'lax'`, backend `path: '/api/v1/auth'`, `maxAge: 7d`). Importantly, `auth.routes.ts:15` applies `verifyCookieOrigin` on `POST /refresh`, so our Auth BFF forwards `Origin` upstream and rewrites the cookie onto our origin with `Path=/api/auth`, `SameSite=Lax`, `HttpOnly`, `Secure` in prod.
- **Guest Cart Cookie:** **`diano_cart_token`** (`cart.controller.ts:11,24-30`: `httpOnly: true`, `maxAge: 30d`). Backend also sets `x-cart-token` response header; our proxy strips `x-cart-token` from browser responses and relays `diano_cart_token` as a first-party HttpOnly cookie (`Path=/api/proxy`).
- **Guest Checkout Cookie:** **`diano_checkout_secret`** (`checkout.controller.ts:13,35-41`: `httpOnly: true`, `maxAge: 2h`). Backend also sets `x-checkout-secret` response header; our proxy strips it from browser responses, relays `diano_checkout_secret` as a first-party HttpOnly cookie (`Path=/api/proxy`), injects `guestSecretToken` into `POST /orders` JSON body, and injects `x-guest-token` on `/payments/*` (`payments.controller.ts:22-23,95`).

---

## 4. Live BFF Smoke Probe Results (`next start` on port 3025)

- `GET /api/proxy/public/site-config` → `502` (`Cache-Control: private, no-store`, `{"success":false,"message":"Upstream API is temporarily unavailable"}`) — `diano-server` is not currently running on `http://localhost:5000`. To test against live backend: start `diano-server` (`cd ../diano-server && npm run dev`) and visit `http://localhost:3000/api/proxy/public/site-config`.
- `GET /api/proxy/admin/orders` → **`404`** (`{"success":false,"message":"Endpoint not found"}`) — admin route blocked.
- `GET /api/proxy/internal/jobs` → **`404`** (`{"success":false,"message":"Endpoint not found"}`) — internal route blocked.
- `POST /api/proxy/cart/items` (`Sec-Fetch-Site: cross-site`) → **`403`** (`{"success":false,"message":"Cross-site request blocked"}`) — cross-site mutation blocked.

---

## 5. Problems, Deviations & Open Questions Before Task 3

- **Pre-approved package added:** Installed `server-only` (0 vulnerabilities) to guarantee `src/lib/server-config.ts`, `src/lib/bff/helpers.ts`, and `src/lib/api/server-fetch.ts` can never be imported into client bundles.
- **BigInt literal target:** `tsconfig.json` targets `ES2017`, so `BigInt(-1)` / `BigInt(1)` was used instead of `-1n` / `1n` in `src/lib/money/index.ts`.
- **No heavy packages imported:** Zero imports of `socket.io-client`, `framer-motion`, or `@tanstack/react-query-devtools` in this task (devtools will be lazy-loaded dev-only when wiring interactive layouts).
- **Open Question Before Task 3:** Would you like `next.config.ts` to allow `res.cloudinary.com` and `localhost:5000` (dev-only) in `images.remotePatterns` as part of Task 3 (Theme, Fonts & Layout Shell)?
