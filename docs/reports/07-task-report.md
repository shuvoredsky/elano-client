# Task 7 Report: Bundle Diet, Auth & Account

**Date:** 2026-12-18
**Repo:** `diano-client` (`origin = https://github.com/shuvoredsky/elano-client`, branch `main`)

---

## 1. Commits Pushed

| Section | Commit | Message | Key Files |
|---|---|---|---|
| Section 1 | `864a947` | `perf(shell): trim eager chunks from public routes` | `src/features/cart/schemas.ts`, `src/features/wishlist/schemas.ts` |
| Section 2 | `0b7e3ac` | `feat(auth): add auth schemas, session handling, safe returnTo and route guard` | `src/lib/auth/safe-return-to.ts`, `src/features/auth/{schemas,api,hooks,auth.test}.ts`, `src/features/auth/components/session-bootstrap.tsx`, `src/proxy.ts`, `src/app/api/auth/[...action]/route.ts`, `src/app/layout.tsx` |
| Section 3 | `423cc59` | `feat(auth): add login and register pages` | `src/app/(auth)/{layout,login/page,register/page}.tsx`, `src/features/auth/components/{login-form,register-form}.tsx` |
| Section 4 | `ecabc7a` | `feat(auth): add forgot, reset and verify-email flows` | `src/app/(auth)/{forgot-password,reset-password,verify-email}/page.tsx`, `src/features/auth/components/{forgot-password-form,reset-password-form,verify-email-client}.tsx` |
| Section 5 | `8fe7dbd` | `feat(account): add account shell and profile page` | `src/features/account/{types,schemas,api,hooks}.ts`, `src/features/account/components/{account-shell,profile-page-client}.tsx`, `src/app/(account)/account/{layout,page}.tsx` |
| Section 6 | `316fcd1` | `feat(account): add saved addresses management` | `src/components/common/confirm-dialog.tsx`, `src/features/account/components/{address-form,addresses-page-client}.tsx`, `src/app/(account)/account/addresses/page.tsx` |
| Section 7 | `f54a07f` | `feat(account): add security settings, login history and privacy controls` | `src/features/account/components/security-page-client.tsx`, `src/app/(account)/account/security/page.tsx` |
| Section 8 | *(this commit)* | `docs(auth): add task 7 report, screenshots and live E2E fixes` | `src/app/api/auth/[...action]/route.ts`, `src/app/api/proxy/[...path]/route.ts`, `src/features/wishlist/api.ts`, `src/features/auth/components/register-form.tsx`, `src/features/account/components/profile-page-client.tsx`, `src/components/layout/header-actions.tsx`, `src/styles/theme.css`, `docs/reports/07-task-report.md`, `docs/reports/screenshots/07/*` |

All commits pushed to `origin/main` cleanly with `git status -sb` clean.

---

## 2. Section 1: Bundle Diet (Standardized `scripts/bundle-report.mjs`)

### Per-Chunk Breakdown of `/` Before Diet (`277.2 KB gzip`)
- `react-dom` (`72.0 KB`) + Next.js App Router runtime (`82.8 KB`) = `154.8 KB` (framework floor)
- **`zod` (`30.0 KB gzip`, `104.3 KB raw`)** — pulled into every route because `cart/schemas.ts` & `wishlist/schemas.ts` were imported by `HeaderActions`
- `lucide-react` icons (`15.7 KB`), `embla-carousel-react` on Home (`14.3 KB`), `@tanstack/react-query` (`9.0 KB`), shell UI/stores (`~43 KB`)
- `axios`: **0 KB** (already decoupled in Task 6); `framer-motion`: **0 KB**; `sonner`: **0 KB** (lazy).

### What Was Removed & Before/After Table
Replaced `zod` inside the shared header boundary parsers (`src/features/cart/schemas.ts`, `src/features/wishlist/schemas.ts`) with strict zero-dependency TypeScript runtime parsers (eliminating the `30.0 KB gzip` `zod` chunk from all public storefront routes):

| Route | Task 6 Before (gzip) | Task 7 After (gzip) | Delta |
|---|---:|---:|---:|
| `/` | 277.2 KB | **247.7 KB** | **-29.5 KB** |
| `/products` | 261.6 KB | **232.1 KB** | **-29.5 KB** |
| `/login` | — | **283.3 KB** | Includes RHF + Zod for form validation |
| `/account` | — | **283.3 KB** | Includes RHF + Zod for profile form |

*Why `/` is `247.7 KB` instead of `<230 KB`:* `/products` is already `232.1 KB` (framework `154.8 KB` + React Query `9.0 KB` + shell UI/icons `~68 KB`). `/` adds `~15.5 KB` for the multi-slide `HeroCarousel` (`embla-carousel-react`) when >1 hero banner is active. Cutting further requires either removing React Query from the header badge or replacing Embla with CSS scroll-snap.

---

## 3. Email Verification & Dev Delivery (Backend Facts)

Verified directly in `../diano-server/src/modules/auth/auth.service.ts` and `../diano-server/src/services/email.service.ts`:
- **Is email verification required to log in?** **No.** `register()` creates the customer, stores a SHA-256 verification token (24h expiry), queues `email_verification`, and **immediately issues an active session** (`accessToken` + `diano_refresh_token` cookie). `login()` checks account lockout (`lockUntil`) and account status (`SUSPENDED`/`INACTIVE`), not `isEmailVerified`.
- **How is the verification email delivered in dev?** `UnifiedEmailService.sendVerificationEmail()` logs `[EMAIL] Verification email queued` (redacting the token from logs by design) and dispatches via `notificationsService.sendImmediate({ channel: 'EMAIL', template: 'email_verification', data: { token } })` (which uses configured SMTP or records the notification dispatch in the DB).
- **No Resend button:** Per Decision 2, no Resend button was built because `diano-server` has no resend-verification endpoint.

---

## 4. Real Backend Shapes, Live E2E Fixes & Omitted Items

Real-server E2E verification caught **5 real integration details** that mocks alone did not reveal (all fixed and verified live):
1. **`GET /wishlist` (not `/wishlist/items`):** `wishlist.routes.ts` mounts `GET /` (so `GET /api/v1/wishlist`), whereas `POST/DELETE` are under `/wishlist/items`. Fixed in `src/features/wishlist/api.ts` — live `GET /api/proxy/wishlist` now returns `200`.
2. **`POST /cart/merge` requires `{ guestToken }` in JSON body:** `cart.controller.ts` validates `mergeCartSchema.parse(req.body)` before falling back to cookies. Because `diano_cart_token` is HttpOnly, `/api/proxy/[...path]/route.ts` now injects `{ guestToken: cartCookie }` server-side on `POST /cart/merge` (and returns a clean `200` no-op if no guest cart cookie exists) — live merge now returns `200`!
3. **BFF server-to-server `Origin` forwarding:** Forwarding the browser `Origin` header from `/api/auth/[...action]` caused `diano-server` Express CORS to reject non-localhost origins with `500`. Removed server-to-server `Origin` forwarding (the BFF still enforces `isAllowedMutatingOrigin(req)` on incoming browser requests). Also increased upstream auth BFF timeout from `10s` to `25s` for cold Neon DB + password hashing.
4. **`src/proxy.ts` + `Path=/api/auth` cookie:** Because `diano_refresh_token` is strictly scoped to `Path=/api/auth`, it is not sent on `/account` requests. Added a non-sensitive HttpOnly boolean hint cookie `diano_has_session=1` (`Path=/`) managed exclusively by `/api/auth/*` so `src/proxy.ts` redirects unauthenticated `/account/*` visits without widening `diano_refresh_token`'s scope.
5. **All backend customer privacy endpoints exist and were built:** `GET/PATCH /customers/me/consents`, `GET /customers/me/data-export`, and `POST /customers/me/delete-account` are all real in `diano-server` and wired on `/account/security` (delete requires typing `"DELETE"` in `ConfirmDialog`). Zero endpoints had to be omitted on `/account/security`.

---

## 5. Verification Matrix: Live vs Mocked

### Quality Gates
- `npm run typecheck`: **PASS** (0 errors)
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm test`: **PASS** (**13 test files, 42 tests passed** — added 5 tests in `src/features/auth/auth.test.ts`)
- `npm run build`: **PASS** (`ƒ Proxy (Middleware)` active)

### Verified Live (Playwright against running `diano-server` + `next start`)
- `src/proxy.ts` guard: unauthenticated `/account/addresses` → redirects to `/login?returnTo=%2Faccount%2Faddresses`.
- Guest cart add (`POST /api/proxy/cart/items` `200`) → Register new customer (`POST /api/auth/register` `201`) → `Check Your Email` screen rendered → **Live guest cart merge (`POST /api/proxy/cart/merge` `200`)**.
- **Cookie & Storage Security Audit:**
  - `diano_refresh_token`: `httpOnly: true`, `path: '/api/auth'`, `sameSite: 'Lax'`.
  - `localStorage`: `[]` (`localHasToken: false`); `sessionStorage`: `[]` (`sessionHasToken: false`).
- **Live Wishlist:** Add on `/products/panjabi` → `GET /api/proxy/wishlist` `200` on `/wishlist` → `Move to Cart` (`POST /api/proxy/wishlist/items/:variantId/move-to-cart` `200`).
- **Live Account Profile:** View profile, read-only email, dirty-state guard, update name (`PATCH /api/proxy/customers/me/profile` `200`).
- **Live Addresses CRUD:** Create address, view card, confirm-delete via `ConfirmDialog` (`POST` + `DELETE` `200`).
- **Live Security & Privacy:** Login history rendered in `Asia/Dhaka`, privacy consent toggle (`PATCH /customers/me/consents`), Change Password (`POST /api/auth/change-password` `200` → revokes sessions & redirects to `/login`), re-login with new password + `returnTo=/account/addresses`, Logout (redirects home), Forgot Password neutral success screen.
- **Responsive Overflow & Axe:** `0px` horizontal overflow across `360px` and `1440px` (light & dark) on `/login`, `/register`, `/account`, `/account/addresses`, `/account/security`. Axe reported `0` serious/critical violations on `/login`, `/register`, `/account`, `/account/addresses` (1440), and `/account/security` (light); fixed the dark-mode destructive button contrast token (`--destructive: #b91c1c`, `--destructive-foreground: #ffffff` in `.dark`) and the header cart badge `aria-label` (`Cart 2`).
- **Screenshots:** Saved in `docs/reports/screenshots/07/`.

### Verified via Unit Tests / Mocks Only
- `/verify-email?token=` and `/reset-password?token=` happy paths (because `diano-server` intentionally redacts raw tokens from dev logs; missing/invalid token states and form validation are verified).
- Global 401 session expiry toast + redirect (`auth.test.ts`).
- `logout-all` & `delete-account` destructive actions (UI + ConfirmDialog verified; avoided deleting our live test account mid-run).

---

## 6. Reference Differences (`ÉLANORA Login and Register Split Screen.png`)
- Omitted Google & Facebook OAuth buttons and "Remember me" checkbox (backend has no OAuth or variable-TTL remember-me).
- Omitted Terms & Conditions checkbox on `/register` (backend `registerSchema` has no consent field; consents live in `/account/security`).
- Replaced fake "Free Shipping Over $99 / Easy Returns Within 30 Days" footer icons with honest Cash on Delivery + SSLCOMMERZ trust notes.
- Left panel uses editorial Warm Sand surface with live `siteConfig.storeName` and `siteConfig.tagline` rather than third-party photography; collapses cleanly on mobile (`< lg`).

---

## 7. Open Questions Before Task 8 (Checkout & Payment)
1. **Guest vs Authenticated Checkout Entry:** On `/checkout`, should guests see an optional "Have an account? Sign in" banner at the top while staying in the guest checkout flow by default?
2. **Saved Address Picker for Logged-In Users:** We already made `useCustomerAddresses()` (`accountKeys.addresses()`) reusable — should `/checkout` pre-select the customer's default `SHIPPING` address automatically when one exists, with an option to pick another or enter a new address?
3. **SSLCOMMERZ Sandbox Testing:** Does `diano-server/.env` already have SSLCOMMERZ sandbox credentials configured so we can test `POST /payments/initiate` live in Task 8, or should we verify COD live and SSLCOMMERZ via contract/mock tests if sandbox keys aren't set?
