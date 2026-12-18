# Task 6 Report: Cart (Mini-Cart + `/cart`) and Wishlist

**Date:** 2026-12-18
**Repo:** `diano-client` (`origin = https://github.com/shuvoredsky/elano-client`, branch `main`)

---

## 1. Commits Pushed

| Section | Commit | Message | Key Files |
|---|---|---|---|
| Section 1 | `6fe11a3` | `perf(catalog): lazy-load price filter form and standardize bundle measurement` | `src/features/catalog/components/lazy-price-filter-form.tsx`, `src/features/catalog/components/catalog-listing-view.tsx`, `scripts/bundle-report.mjs`, `package.json` |
| Section 2 | `af10041` | `feat(cart): add cart queries, mutations and optimistic updates` | `src/features/cart/{types,schemas,api,hooks,cart.test}.ts`, `src/app/layout.tsx`, `src/lib/query/query-client.ts`, `src/components/product/quick-add-button.tsx`, `src/features/product/components/purchase-panel.tsx`, `src/components/layout/header-actions.tsx` |
| Section 3 | `4fc4aa2` | `feat(cart): add lazy mini-cart drawer` | `src/features/cart/components/mini-cart-drawer.tsx`, `src/components/layout/header-actions.tsx` |
| Section 4 | `5239525` | `feat(cart): add cart page with stock validation` | `src/app/(shop)/cart/page.tsx`, `src/features/cart/components/cart-page-client.tsx` |
| Section 5 | `f8e948d` | `feat(wishlist): add wishlist queries, mutations and shared heart state` | `src/features/wishlist/{types,schemas,api,hooks,wishlist.test}.ts`, `src/components/product/wishlist-heart-button.tsx`, `src/components/layout/{header-actions,mobile-bottom-nav}.tsx` |
| Section 6 | `829cf08` | `feat(wishlist): add wishlist page` | `src/app/(account)/wishlist/page.tsx`, `src/features/wishlist/components/wishlist-page-client.tsx`, `next.config.ts` |
| Section 7 | *(this commit)* | `docs(cart): add task 6 report, screenshots and axe/bundle polish` | `src/lib/api/{api-error-class,api-error}.ts`, `src/components/layout/header-actions.tsx`, `docs/reports/06-task-report.md`, `docs/reports/screenshots/06/*` |

All commits pushed to `origin/main` cleanly with `git status -sb` clean.

---

## 2. Section 1: Listing Bundle Fix & Standardized Measurement Method

### Standardized First Load JS Method (`npm run bundle:report` / `scripts/bundle-report.mjs`)
- Starts `next start` against the production `.next` build, fetches the rendered HTML of each route, extracts every unique `<script src="/_next/static/chunks/*.js">` tag (the exact initial JS downloaded on first paint, excluding `next/dynamic` lazy chunks), and sums their gzipped byte sizes from `.next/static/chunks/`.
- **Why Task 5 reported `212.7 KB` vs `228.7 KB` for `/`:** Section 1 of Task 5 summed chunks from `build-manifest.json` + `page_client-reference-manifest.js`, which missed app-router layout/runtime chunks injected directly into HTML. Section 9 measured the rendered HTML `<script>` tags (`228.7 KB`). From Task 6 onward, every report uses `scripts/bundle-report.mjs` exclusively.

### Listing Route Before vs After (Section 1)
- **Method chosen:** `next/dynamic` (`LazyPriceFilterForm`, `ssr: false`) with a matching-height skeleton (`PriceFilterSkeleton`, zero CLS), keeping React Hook Form + Zod (`useZodForm`, `Form`, focus-first-invalid, inline `role="alert"` errors) 100% intact per Standing Rule B.
- **Result (Section 1):**
  - `/products`: **296.6 KB → 217.8 KB gzip** (**-78.8 KB**)
  - `/search?q=panjabi`: **296.6 KB → 220.0 KB gzip** (**-76.6 KB**)

### Final Task 6 First Load JS Table (after unifying shared React Query cart/wishlist cache + decoupling `ApiError` from `axios`)

| Route | Initial First Load JS (gzip) | Chunks |
|---|---:|---:|
| `/` | 277.2 KB | 16 |
| `/products` | 261.6 KB | 15 |
| `/cart` | 264.5 KB | 15 |
| `/wishlist` | 263.1 KB | 15 |
| `/products/cotton-panjabi-deep-test` | 265.4 KB | 16 |

*Transparency note:* Decoupling `ApiError` from `axios` (`src/lib/api/api-error-class.ts`) saved **20.8 KB gzip** on every route (`298.0 → 277.2 KB` on `/`). The remaining ~44 KB increase vs Section 1 is `@tanstack/react-query` in `RootLayout` + `zod` inside `cart/schemas.ts` & `wishlist/schemas.ts` imported by `HeaderActions` so the header badge, mini-cart drawer, `/cart`, and `/wishlist` share a single cache. This can be trimmed further in Task 10 (e.g. `zod/v4/mini` for shell boundary schemas).

---

## 3. Real Backend Shapes vs OpenAPI & Money Fields Audit

Verified directly against `../diano-server/src/modules/cart/` and `../diano-server/src/modules/wishlist/` plus live `diano-server` (`http://127.0.0.1:5000/api/v1`):

1. **Cart envelope (`GET/POST/PATCH/DELETE /cart`):**
   - Real shape: `{ success: true, data: { cart: { id, userId, isGuest, items: [...], totals: { subtotal, totalItems, distinctItems } } } }`.
   - Note: `data.cart` wrapper was previously missed in Task 3's `header-actions.tsx` (fixed now via `parseCartResponse`).
   - **Money fields provided by server (Decimal strings):** `item.price` (unit price), `item.lineTotal`, `item.compareAtPrice` (`string | null`), `totals.subtotal`.
   - **Money fields NOT provided on `/cart`:** `shipping`, `tax`, `discount`, `grandTotal`. Per Decision 3, we display ONLY server `price`, `lineTotal`, and `totals.subtotal` (plus `"Calculated at checkout"` for shipping) and perform zero client money math.
   - **Other missing cart item fields:** `productSlug` and `variant.attributes` are not included on `CartResponseDto` items (only `name`, `sku`, `productId`, `variantId`, `thumbnailUrl`).
2. **Cart validation (`POST /cart/validate`):**
   - Real shape: `{ success: true, data: { isValid, issues: [{ variantId, productId?, issue: 'PRICE_CHANGED'|'OUT_OF_STOCK'|'INSUFFICIENT_STOCK'|'UNAVAILABLE', message, oldPrice?, newPrice?, availableQuantity?, requestedQuantity? }], updatedTotals: { subtotal, totalItems, distinctItems } } }`.
3. **Cart merge (`POST /cart/merge`):**
   - Real shape: `{ success: true, data: { mergedCartId, itemsCount, clampedItems: [{ variantId, requestedQuantity, mergedQuantity, reason: 'CLAMPED_TO_STOCK'|'CLAMPED_TO_LIMIT' }] } }`.
4. **Wishlist (`GET/POST/DELETE /wishlist/items` & `POST /wishlist/items/:variantId/move-to-cart`):**
   - Real `GET/POST/DELETE` shape: `{ success: true, data: { wishlist: { id, userId, totalItems, items: [{ id, productId, variantId, productName, variantName, sku, price, compareAtPrice, thumbnailUrl, inventoryType, isAvailable, createdAt }] } } }`.
   - **Quirk discovered:** `POST /wishlist/items/:variantId/move-to-cart` returns `{ success: true, data: { wishlist: { wishlist: { id, userId, totalItems, items } }, cartItemAdded: true } }` (double-nested `wishlist.wishlist`). `parseWishlistResponse` handles both shapes safely.
   - **Missing wishlist fields:** `productSlug` and `variant.attributes` are not returned on `WishlistItemDto`.

---

## 4. Verification Matrix: Live vs Mocked

### Quality Gates
- `npm run typecheck`: **PASS** (0 errors)
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm test`: **PASS** (**12 test files, 37 tests passed** — added 4 cart tests + 3 wishlist tests)
- `npm run build`: **PASS**

### Verified Live (Guest E2E via Playwright against running `diano-server` + `next start`)
- Add to Bag on in-stock PDP (`/products/panjabi`) → `POST /api/proxy/cart/items` `200` → mini-cart drawer opens automatically with real item & server subtotal (`৳2,520`).
- Increment quantity in mini-cart drawer → `PATCH /api/proxy/cart/items/:variantId` `200` → quantity updates to `2`.
- Navigate via "View Cart" → `/cart` loads and calls `POST /api/proxy/cart/validate` `200`.
- Remove item on `/cart` → `DELETE /api/proxy/cart/items/:variantId` → transitions to empty cart state.
- Visit `/wishlist` as guest → renders `"Sign in to see your wishlist"` with `returnTo=%2Fwishlist` and makes **0** requests to `/api/proxy/wishlist`.
- **Overflow:** `0px` horizontal overflow across `360px`, `768px`, and `1440px` (light & dark) on drawer, populated `/cart`, empty `/cart`, and `/wishlist` guest state.
- **Axe Accessibility:** `0` serious/critical violations on mini-cart drawer (1440 light/dark, 360 light) and `/wishlist` guest state (1440 light/dark, 360 light). On `/cart`, axe initially flagged `label-content-name-mismatch` on the header cart badge number; fixed in `HeaderActions` by adding `aria-hidden="true"` to the badge count `<span>`s.
- **Screenshots:** Saved in `docs/reports/screenshots/06/` (`drawer`, `cart`, `cart-empty`, `wishlist-guest` at `360`, `768`, `1440`, light & dark).

### Verified via Unit Tests / Mocks Only (Pending Task 7 Login)
- Authenticated wishlist flows (`GET/POST/DELETE /wishlist/items`, `POST /wishlist/items/:variantId/move-to-cart`, optimistic rollback) — login UI arrives in Task 7; covered in `src/features/wishlist/wishlist.test.ts`.
- `mergeGuestCart()` (`POST /cart/merge` with `clampedItems`) — reusable helper built and unit-tested in `src/features/cart/cart.test.ts`; will be wired into login in Task 7.
- Blocking `/cart/validate` UI states (`OUT_OF_STOCK`, `INSUFFICIENT_STOCK`, `UNAVAILABLE`) — mapper & rollback unit-tested; live seeded cart item (`panjabi`) had stock so returned `isValid: true`.

---

## 5. Differences from Reference Images (and Why)

- **`/cart` vs `ÉLANORA Elegant Beige Shopping Cart.png`:**
  - Removed coupon input box; replaced with `"Have a promo code? Apply it at checkout."` (Decision 1).
  - Removed estimated tax, free-shipping threshold ("Over $99"), and "30 days easy returns" claims (no backend data; replaced with honest COD + SSLCOMMERZ trust notes and `"Shipping: Calculated at checkout"`).
  - Omitted "You May Also Like" carousel on `/cart` (no cart-recommendations endpoint).
  - Cart items display `name` + `sku` rather than separate Color/Size badges because `CartResponseDto` does not include `attributes` or `productSlug`.
- **`/wishlist` vs `ÉLANORA Minimalist Wishlist Page.png`:**
  - Omitted "Share Wishlist" and "Clear All" buttons (Decision 2, no backend).
  - Omitted inline color/size selectors and rating stars on wishlist cards (`WishlistItemDto` stores a single `variantId`/`variantName` and omits ratings/slug).
  - Omitted "You May Also Like" carousel (no wishlist-recommendations endpoint).

---

## 6. Open Questions Before Task 7 (Auth & Account)

1. **Post-login cart merge UX:** When `mergeGuestCart()` succeeds after login and returns `clampedItems.length > 0` (e.g., item quantity clamped to available stock or max limit 10), should we show an informational toast summarizing the adjustment and keep the user on their `returnTo` route?
2. **Email verification gate:** After registration, `diano-server` sends a verification email — should `/register` redirect to a "Check your email" confirmation screen (or `/verify-email` notice) while allowing immediate browsing?
3. **Account navigation routes:** Confirm the Task 7 account routes to build: `/account` (profile + overview), `/account/addresses`, `/account/orders` + `/account/orders/[id]`, `/account/security` (change password, logout-all, login history), plus `/wishlist` (done) and public `/track-order` (Task 8/9).
