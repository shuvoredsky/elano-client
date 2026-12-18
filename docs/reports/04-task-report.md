# Task 4 of 10 — Cross-cutting Foundations & Home Page Report (`04-task-report.md`)

**Date:** 2026-12-18  
**Branch:** `main`  
**Remote:** `https://github.com/shuvoredsky/elano-client.git`

---

## 1. Commits Table (All Pushed to `origin/main`)

| Section | Commit Hash | Message | Key Files |
| --- | --- | --- | --- |
| Section 1 | `558b3bb` | `feat(errors): add error mapper, notify helper and global error handling` | `src/lib/errors/{index,errors.test}.ts`, `src/lib/notify.ts`, `src/lib/query/query-client.ts`, `src/components/common/{error-boundary,query-error-state,app-toaster,lazy-toaster}.tsx`, `src/app/{global-error,layout}.tsx`, `src/lib/i18n/strings.ts` |
| Section 2 | `3b3a235` | `feat(forms): add zod form kit with focus-on-error and server error mapping` | `src/components/form/{index,form-kit.test}.tsx`, `src/hooks/use-zod-form.ts`, `src/lib/validation/primitives.ts` |
| Section 3 | `785215f` | `feat(home): add cached home data fetchers` | `src/features/home/{types,mappers,mappers.test,api}.ts` |
| Section 4 | `5c9c820` | `feat(product): add reusable product card, grid and skeleton` | `src/components/product/{product-card,product-grid,wishlist-heart-button,quick-add-button}.tsx` |
| Section 5 | `256429d` | `feat(home): add hero carousel and secondary banners` | `src/features/home/components/{hero-slide,hero-carousel,hero-section,secondary-banners}.tsx` |
| Section 6 | `5e9d27b` | `feat(home): add category strip, merchandising sections and featured grids` | `src/features/home/components/{category-strip,merchandising-sections,featured-and-new}.tsx` |
| Section 7 | `4119aa5` | `feat(home): add flash sale block with live countdown` | `src/features/home/components/{flash-sale-countdown,flash-sale-section}.tsx` |
| Section 8 | `8e50e47` | `feat(home): assemble home page with metadata and structured data` | `src/lib/seo/json-ld.ts`, `src/app/(public)/page.tsx` |
| Section 9 | *(final commit)* | `docs(home): add task 4 report and screenshots` | `docs/reports/04-task-report.md`, `docs/reports/screenshots/04/*.png` |

---

## 2. Real Live Backend Shapes & OpenAPI vs Real Notes (`diano-server` on port 5000)

- **`GET /api/v1/public/banners?placement=HOME_HERO` (`200 OK`):** Returns array of `{ id, placement, title, subtitle, desktopImage, mobileImage, altText, linkUrl, ctaText, startsAt, endsAt, isActive, sortOrder }`. Note: in dev, `desktopImage` / `mobileImage` use local `/uploads/banners/...` paths (resolved against `API_BASE_URL` in dev; production must use Cloudinary HTTPS URLs).
- **`GET /api/v1/public/banners?placement=HOME_SECONDARY`, `/public/sections`, `/flash-sales` (`200 OK`):** All returned `data: []` on current DB seed; all sections degrade cleanly (hidden when empty).
- **`GET /api/v1/products/featured` & `GET /api/v1/products?sortBy=newest` (`200 OK`):** Returns `PublicProductDto[]` containing `pricing: { mrp, discountType, discountValue, discountAmount, sellingPrice }` (Decimal strings), `variants: PublicVariantDto[]`, `images: PublicProductImageDto[]`.
- **OpenAPI vs Real Difference:** Product list items expose a nested `pricing` object (`mrp`, `sellingPrice`, `discountType`, `discountValue`) alongside `variants[].price` / `compareAtPrice`, whereas section product lists (`GET /public/sections/:slug/products`) omit `variants[]`. Our Zod boundary mapper (`src/features/home/mappers.ts`) safely handles both shapes without unchecked `as` casts.

---

## 3. ProductCard Wishlist Heart & Quick-Add Decisions

- **Wishlist Heart:** **Enabled** on cards whenever `defaultVariantId` (`variants[0]?.id`) is present in the payload (`/products/featured`, `/products?sortBy=newest`). Guests get a toast (*"Please sign in to save items to your wishlist"*) with a `Sign In` action linking to `/login?returnTo=<productHref>`. Automatically **hidden** on section cards where the backend omits `variants[]`.
- **Quick Add to Bag:** **Enabled ONLY** when a product has **exactly one active variant** (`singleVariantId !== null`); multi-variant products render a clean **"View Options"** link to `/products/[slug]`.

---

## 4. Quality Gates, First Load JS & Read-Only Bundle Analysis

- **`npm run typecheck`:** PASS (`0` errors)
- **`npm run lint`:** PASS (`0` errors, `0` warnings)
- **`npm test` (Vitest):** **8 files, 24 passed, 0 failed**
- **`npm run build`:** PASS (`5.9s` Turbopack compile, `0` CSS warnings)
- **Live Playwright Home Audit (`360`, `768`, `1440` × light & dark):** **`0px` horizontal overflow** on all 6 checks; **Axe:** **`0` serious/critical violations** in both light & dark modes.
- **First Load JS on `/`:** **`242.9 KB` gzip** vs Task 3's `221.5 KB` (`+21.4 KB` from adding `QuickAddButton` / `WishlistHeartButton` / `notify` / `auth-store`).

### Read-Only Bundle Analysis — Top 10 Initial JS Chunks on `/` (`242.9 KB` total gzip)
| # | Chunk | Scope | Gzip | Raw | Primary Contributor |
| --- | --- | --- | ---: | ---: | --- |
| 1 | `1_u-2gdd5cbtm.js` | `shared-root` | `71.9 KB` | `229.0 KB` | `react-dom`, `next/app-router`, `turbopack-runtime` |
| 2 | `1qzica571798f.js` | `shared-root` | `45.3 KB` | `163.1 KB` | Next.js 16 RSC flight client core |
| 3 | `0cz1d0mv5g_q7.js` | `shared-root` | `38.6 KB` | `110.0 KB` | `next-polyfills` (legacy polyfill bundle) |
| 4 | `1yg6ivcitzl2-.js` | `home-app` | `21.7 KB` | `58.8 KB` | `axios` (pulled via `useAuthStore` → `auth-store.ts`) |
| 5 | `2uypvhmneb9tb.js` | `home-app` | `11.3 KB` | `29.3 KB` | `lucide-react` icons |
| 6 | `14kybbanna911.js` | `home-app` | `11.2 KB` | `29.0 KB` | Next.js Link/Image client helpers |
| 7 | `3tm_6zzz9u8hs.js` | `home-app` | `10.4 KB` | `25.2 KB` | App client islands + Zustand |
| 8 | `35tc6uk22qin7.js` | `home-app` | `9.6 KB` | `35.2 KB` | `sonner` (pulled via `notify.ts` in card buttons) |
| 9 | `13lskj3ci5ku1.js` | `shared-root` | `7.1 KB` | `24.2 KB` | `next/app-router` navigation |
| 10 | `35850q_5f9pgr.js` | `home-app` | `6.1 KB` | `21.5 KB` | Theme/shell client utilities |

**Concrete Optimization Proposals for Task 10 (no refactor done now):**
1. Replace `axios.post('/api/auth/refresh')` inside `src/stores/auth-store.ts` with native `fetch` → saves **`-21.7 KB` gzip** on `/` and all public routes.
2. Dynamically `import('@/lib/notify')` inside click handlers of `WishlistHeartButton` and `QuickAddButton` → saves **`-9.6 KB` gzip** on `/`.
3. Total easy win in Task 10: **`-31.3 KB` gzip** (bringing `/` down to **`~211 KB`**, i.e., `~42 KB` app-only above Next 16's `168.9 KB` framework baseline).

---

## 5. Where Home Differs from Reference Images & Why

- **Omitted per Task 1 Audit & Decisions:** Customer testimonials carousel, Instagram `@...` photo grid, Newsletter signup bar, Brand logos strip (zero backend endpoints).
- **Factual Trust Strip:** Displays strictly real Bangladesh assurances (`Cash on Delivery available across Bangladesh` · `Secure online payments via SSLCOMMERZ`) instead of unconfigured "$99 Free Shipping / 30 Days Returns".
- **Hero Fallback:** Ready to display a minimal editorial hero using `siteConfig.tagline` + `/products` CTA whenever `HOME_HERO` has 0 active banners.

---

## 6. Open Questions Before Task 5 (Catalog & Search)

1. For `/products` and `/categories/[...slug]`, what default page size do you prefer (`12` or `16` items per page)?
2. For `sortBy=price_asc` / `price_desc` (which `diano-server` currently sorts page-locally), should we still expose them in the sort dropdown alongside `Newest`, `Most Popular`, `Name A–Z`, `Name Z–A`?
