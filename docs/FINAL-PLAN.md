# Final Plan & Project Summary (`diano-client`, Tasks 1–10)

## 1. Completed Milestones (Tasks 1–10)
1. **Task 1:** Next.js 16 + React 19 + TS strict + Tailwind v4 setup, OpenAPI types, full reference UI audit.
2. **Task 2:** BFF auth (`/api/auth/[...action]`) & proxy (`/api/proxy/[...path]`), Decimal money helpers, `Asia/Dhaka` date helpers, HTML sanitizer & safe URL utilities.
3. **Task 3:** Editorial ivory/sand/espresso design system, Light + Warm Espresso Dark mode, Cormorant Garamond + Plus Jakarta Sans + Hind Siliguri fonts, responsive shell (header, footer, mobile drawer & bottom nav).
4. **Task 4:** Central `ApiError` handling, `notify` toast kit, RHF + Zod form kit (`useZodForm`), SSR/ISR Home page (hero, categories, flash sales, merchandising sections).
5. **Task 5:** Catalog listing (`/products`, `/categories/[...slug]`, `/search`), PDP (`/products/[slug]`), variant selection, related products, moderated reviews.
6. **Task 6:** Cart data layer with optimistic rollback & `mergeGuestCart`, lazy `MiniCartDrawer`, `/cart` with `POST /cart/validate`, Wishlist + `/wishlist`.
7. **Task 7:** Bundle diet, full auth flows (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`), `src/proxy.ts` guard, `/account` (profile, addresses CRUD, security, consents, export, delete).
8. **Task 8:** Single-page `/checkout`, zone-based shipping, checkout coupons, idempotent order placement, COD confirmation, server-verified `/payment/result`.
9. **Task 9:** `/account/orders`, `/account/orders/[id]` (timeline, cancel, PDF invoice, lazy returns), public `/track-order`, `/account/notifications` + throttled header bell + lazy Socket.IO, SSR CMS `/pages/[slug]`.
10. **Task 10:** Live Playwright E2E suite, bundle & performance trim (`-15.6 KB` on `/`, `-18.3 KB` on `/track-order`, `-9.7 KB` on `/checkout`, `-31.0 KB` on `/payment/result`), strict env-driven CSP & security headers, SEO (`sitemap.xml`, `robots.txt`, canonical, OpenGraph/Twitter, JSON-LD), mobile 44px touch targets & a11y audit, and full production documentation.

## 2. Backend Gaps Consolidated for `diano-server` Owner
See `docs/reports/10-server-findings.md` for full evidence.
- **Resolved (Task 10b):** `POST /api/v1/orders` session lookup patched; COD order, idempotency, order history/detail/timeline, `%PDF` invoice, cancel, and valid `/track-order` are now verified live.
- **P0 (Blocker for SSLCOMMERZ):** `POST /api/v1/payments/initiate` returns `409` on fresh SSLCOMMERZ orders because `POST /orders` pre-creates a `PENDING` payment row.
- **P1:** Migrate remaining local `/uploads/...` media paths in seed/settings to absolute Cloudinary HTTPS URLs.
- **P2:** Optional `GET /api/v1/notifications/unread-count`, `status` filter on customer `GET /api/v1/orders`, `POST /api/v1/auth/resend-verification`, and BD districts endpoint.

## 3. Prioritized Post-Launch Backlog
1. **P0:** Patch `diano-server` `orders.repository.ts:350`, run `E2E_ORDERS_ENABLED=1 npm run test:e2e`, and complete the SSLCOMMERZ sandbox manual QA checklist (`docs/MANUAL-QA.md`).
2. **P0:** Publish `privacy-policy`, `terms`, `return-policy`, and `shipping-policy` in `diano-admin`.
3. **P1:** Wire `reportError()` (`src/lib/errors/`) to Sentry or your production observability backend.
4. **P2:** Consider `zod/mini` or schema-splitting on `/track-order` and `/checkout` if further bundle reduction below `280 KB` is desired.
5. **P2:** Add Bangla locale toggle (`en`/`bn`) to `src/lib/i18n/strings.ts` and `formatBDT` digit formatting when Bangla UI copy is ready.
