# Task 5 Report: Catalog — Listing, Categories, Search, PDP & Reviews

**Date:** 2026-12-18
**Repo:** `diano-client` (`origin = https://github.com/shuvoredsky/elano-client`, branch `main`)

---

## 1. Summary of Completed Sections & Commits

| Section | Description | Commit |
|---|---|---|
| Section 1 | Drop `axios` from `auth-store.ts`, lazy-load `notify` in product cards, add `docs/STANDING-RULES.md` | `1f699de` |
| Section 2 | Catalog server fetchers (ISR + tags), Zod boundary mappers, URL state parsing/serialization, unit tests | `e73433a` |
| Section 3 | Listing UI (`ProductToolbar`, `PriceFilterForm`, `CategoryFilter`, `ActiveFilterChips`, `Pagination`, lazy `MobileFilterSheet`, `CatalogListingView`) | `d2817d2` |
| Section 4 | `/products`, `/categories/[...slug]`, shared `Breadcrumbs` + `BreadcrumbList` JSON-LD | `861e96c` |
| Section 5 | `/search` page (Zod `q` min 2 chars, `noindex`, plain-text query echo, category suggestions) | `6670ebe` |
| Section 6 | `/products/[slug]` gallery, dynamic variant attribute selectors, quantity stepper, Add to Cart, Buy Now, wishlist toggle, sticky mobile bar | `3545396` |
| Section 7 | Sanitized HTML description (`sanitizeHtml` server-side), specifications table, real CMS policy links, `<Suspense>` Related Products, Schema.org `Product` JSON-LD | `69d0833` |
| Section 8 | Lazy-loaded `ReviewsSection` (rating summary, distribution bars, paginated list, `<QueryErrorState>` retry) + `ReviewForm` (Zod mirroring backend, 409/403 handling, moderation notice) + unit tests | `df3cf55` |
| Section 9 | SSR LCP polish on `ProductGallery` + single discount badge on `PriceBlock`, full verification, screenshots, axe audit & this report | *(this commit)* |

---

## 2. OpenAPI vs Real Backend Differences Discovered

Probed live `diano-server` (`http://127.0.0.1:5000/api/v1`) before writing mappers:
1. **`GET /products` pagination envelope:** Returns `{ success: true, data: [...], meta: { pagination: { page, limit, totalItems, totalPages, hasNextPage, hasPrevPage } } }` (nested under `meta.pagination`).
2. **`GET /products/:slug` variants (`PublicVariantDto`):** Exposes `isActive: boolean` and **omits numeric stock** intentionally. Out-of-stock / unavailable state is derived strictly from `isActive`.
3. **`GET /products/:slug` pricing:** Returns `pricing: { mrp, discountType, discountValue, discountAmount, sellingPrice }` as Decimal strings. `discountLabel` (`Save X%`) is rendered directly from `pricing.discountValue` when `discountType === 'PERCENTAGE'` without client-side arithmetic.
4. **`GET /products/:slug/reviews`:** Returns `{ summary: { averageRating, totalReviews, distribution: { "1".."5" } }, items: [], meta: { page, limit, total, totalPages } }`.
5. **Filters:** Backend `GET /products` supports `q`, `categoryId`, `minPrice`, `maxPrice`, `featured`, `sortBy` (`newest`, `popular`, `price_asc`, `price_desc`, `name_asc`, `name_desc`), `page`, `limit`. It ignores `inStock` and `attributes`, so only category + price range filters were built.
6. **Reviews moderation:** Verified in `../diano-server/src/modules/reviews/reviews.validation.ts` (`rating`: int 1–5, `title`: optional max 150, `comment`: min 3 max 2000). Submitted reviews enter `PENDING` moderation before appearing publicly; UI informs the user accordingly.

---

## 3. Design Derivation Notes

- **Listing / Category / Search pages:** No reference images existed for these pages; layout and spacing were derived from the Home product grid, Warm Ivory / Sand / Espresso design tokens, and `docs/reports/01-ui-audit.md` (desktop sticky 240px left filter sidebar, mobile lazy `Sheet` filter drawer, hairline toolbar, URL-driven pagination).
- **Product Detail Page (`/products/[slug]`):** Derived from `reference-images/Elanora Tailored Linen Blazer Detail Page.png` (2-column desktop layout, vertical thumbnail rail + 3:4 portrait main image, serif title, `PriceBlock`, dynamic attribute pills, quantity stepper, Add to Cart + Buy Now + Wishlist heart, hairline-divided Details/Specifications, Related Products). Omitted the 4-circle fabric callouts and video thumbnail per approved Decision 5; no legal/shipping copy was hardcoded.
- **Beyond-last-page handling:** When `page > totalPages` and `totalItems > 0`, `CatalogListingView` renders a friendly message with a direct `<Link>` back to page 1.

---

## 4. Bundle Size Measurements (Production `next build` + `next start`, Gzip)

### Section 1 Quick Wins (`/` First Load JS)
- Before Task 5 (Task 4 baseline): **242.9 KB gzip**
- After Section 1 (native `fetch` in `auth-store.ts` + lazy `notify` in cards): **212.7 KB gzip** (`-30.2 KB`; close to the ~211 KB target).

### Per-Route Initial First Load JS (from rendered HTML `<script>` chunks)

| Route | Initial First Load JS (gzip) | Notes |
|---|---:|---|
| `/` | 228.7 KB | Home ISR (includes shared root + shell + carousels) |
| `/products/[slug]` | 221.5 KB | Lean PDP — `LazyReviewsSection` code-split via `next/dynamic`, `ProductGallery` renders LCP image directly in SSR HTML |
| `/products` | 296.6 KB | Desktop sidebar `PriceFilterForm` includes `react-hook-form` + `zod` synchronously; mobile `MobileFilterSheet` is lazy-loaded |
| `/categories/[...slug]` | 296.6 KB | Same shared `CatalogListingView` |
| `/search?q=panjabi` | 296.6 KB | Same shared `CatalogListingView` |

*Optimization note for Task 10:* Lazy-loading the desktop `PriceFilterForm` below hydration or using a tiny native form submission could trim ~68 KB off `/products`, `/categories`, and `/search` if desired.

---

## 5. Verification Results

- **Unit Tests (`npm test`):** **10 files, 30 tests passed** (added `src/features/catalog/search-params.test.ts` and `src/features/product/review-schema.test.ts`).
- **Typecheck (`npm run typecheck`):** Passed with 0 errors.
- **Lint (`npm run lint`):** Passed with 0 errors, 0 warnings.
- **Production Build (`npm run build`):** Passed cleanly.
- **Live Data Playwright Audit (`360px`, `768px`, `1440px` × `light` & `dark`):**
  - Routes tested against live `diano-server`: `/products`, `/categories/women`, `/search?q=panjabi`, `/products/cotton-panjabi-deep-test`.
  - **Horizontal overflow:** `0px` across all 24 viewport/theme/route checks.
  - **Accessibility (`@axe-core/playwright`):** **0 serious or critical violations** across all 12 audited runs (`1440 light`, `1440 dark`, `360 light` on all 4 routes).
  - **Screenshots:** Saved in `docs/reports/screenshots/05/` (`products`, `category`, `search`, `pdp` × `light-1440`, `dark-1440`, `light-360`).

### Honest Seed-Data Coverage Notes
- Local `diano-server` DB currently has **2 categories** (`women`, `men` with `panjabi -> cotton`) and **3 products** (`cotton-panjabi-deep-test` + 2 panjabis).
- `cotton-panjabi-deep-test` has **0 reviews** and **0 related products** in the local DB, so the Reviews empty state was verified live while populated review cards, multi-page pagination (>12 products), and `RelatedProductsSection` with items were verified via type-safe mappers and unit tests rather than seeded DB rows.
