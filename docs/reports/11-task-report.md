# Task 11 Report — UI Polish (PDP Viewport Fit, Product-Card Hover, PDP Hover Magnifier)

**Date:** 2026-12-19
**Branch:** `main` (`origin = https://github.com/shuvoredsky/elano-client.git`)
**Scope:** Strictly the three requested UI improvements in `diano-client/` only (`diano-server` and `diano-admin` untouched; zero new runtime dependencies; zero client-side money math).

---

## 1. Commits

| Commit | Message | Scope |
|---|---|---|
| `eee47fa` | `feat(pdp): fit gallery inside the laptop viewport` | Single-source `--header-height` & `--pdp-gallery-max-h` tokens, `object-contain` centered gallery stage, sticky desktop gallery, bounded thumbnail rail |
| `11c522c` | `feat(ui): add hover lift, shine and image zoom to product cards` | CSS-only card lift, warm light/dark shadow tokens, image scale, single GPU-composited diagonal shine sweep, `:has(:focus-visible)` keyboard support, `prefers-reduced-motion` fallback (0 KB JS) |
| `c8e5d89` | `feat(pdp): add hover magnifier lens to the product gallery` | `magnifier-config.ts`, pure `magnifier-math.ts` + 6 Vitest unit tests, lazy `next/dynamic` `PdpMagnifierLens` armed only on hover-capable `pointerenter`, 0 CSP violations |
| `49ce325` | `fix(media): resolve local upload URLs on localhost builds and fix 360px header fit` | Resolves local `/uploads/...` URLs against `localhost:5000` in local `next start` builds (preventing 404s from synthetic Cloudinary URLs) and tightens mobile header spacing for 0 overflow at 360px |

---

## 2. Feature 1 — PDP Gallery Fits Laptop Viewport (`>= lg`)

- **Header height source:** Measured live `<header>` height is `102px` (`min-h-9` utility bar + borders + `h-16` nav). Defined once in `src/styles/theme.css`:
  - `--header-height: 6.5rem;`
  - `--pdp-gallery-offset: 7.5rem;`
  - `--pdp-gallery-max-h: clamp(22rem, calc(100dvh - var(--header-height) - var(--pdp-gallery-offset)), 46rem);`
- **Gallery behavior:** Main image uses `object-contain object-center` inside `lg:h-[var(--pdp-gallery-max-h)]` (no cropping, no stretching, shrinks by height). Vertical thumbnail rail (`sm:w-20`) is bounded with `lg:h-full lg:overflow-y-auto`. Desktop gallery is `lg:sticky lg:top-[calc(var(--header-height)+1.25rem)]` so the right info column scrolls normally. Mobile (`360px`) and tablet (`768px`) layouts are unchanged.

### Before vs After Bounding-Box Measurements (`/products/panjabi`, `scrollY === 0`)

| Viewport | Header | Before Main Bottom (approx. `aspect-[3/4]`) | After Stage/Image Bottom | After Thumbs Bottom | Fits Viewport (`<= innerHeight`) | CLS | Overflow-X |
|---|---:|---:|---:|---:|---|---:|---|
| `1280×720` | 102px | ~995px (overflowed by ~275px) | **686px** | **411px** | **YES** (34px margin) | `0` | `false` |
| `1366×768` | 102px | ~1045px (overflowed by ~277px) | **734px** | **411px** | **YES** (34px margin) | `0` | `false` |
| `1440×900` | 102px | ~1065px (overflowed by ~165px) | **866px** | **411px** | **YES** (34px margin) | `0` | `false` |
| `1536×864` | 102px | ~1065px (overflowed by ~201px) | **830px** | **411px** | **YES** (34px margin) | `0` | `false` |
| `1920×1080` | 102px | ~1065px | **926px** | **411px** | **YES** (154px margin) | `0` | `false` |
| `768×1024` (tablet) | — | unchanged | unchanged | unchanged | — | `0` | `false` |
| `360×800` (mobile) | — | unchanged | unchanged | unchanged | — | `0` | `false` |

---

## 3. Feature 2 — Product-Card Hover Effect (CSS-Only, 0 KB JS)

- **Implementation:** Pure CSS in `src/styles/theme.css` (`--shadow-card-hover`, `--card-shine-highlight` for both `:root` light and `.dark` Warm Espresso) and `src/app/globals.css`, applied to the shared Server Component `src/components/product/product-card.tsx` (used across Home, `/products`, `/categories/[...slug]`, `/search`, Related, and Wishlist).
- **Verified Behaviors (Playwright on `/products`):**
  - Hover (light): `transform: matrix(1, 0, 0, 1, 0, -4)` (`translateY(-4px)`), image `scale(1.05)`, warm-tinted shadow, single `transform`-only diagonal shine sweep.
  - Hover (dark): `transform: translateY(-4px)`, dark warm shadow + champagne hairline ring.
  - Keyboard focus (`:has(:focus-visible)`): matches and lifts card (`translateY(-4px)`).
  - Reduced motion (`prefers-reduced-motion: reduce`): `transform: none`, image scale disabled, shine `display: none`, static shadow/border preserved.
  - Touch emulation (`hasTouch: true, isMobile: true`): `(hover: hover) and (pointer: fine)` is `false` (no sticky hover lift), `overflowX: false`.
  - Controls inside card: wishlist heart (`z-10`) and Add to Bag / View Options button remain visible and clickable.

---

## 4. Feature 3 — PDP Hover Magnifier Lens (Lazy Client Island)

- **Single-source config (`src/features/product/magnifier-config.ts`):** `shape: 'circle'`, `sizePx: 160`, `zoom: 2.5`, `minEffectiveZoom: 1.2`.
- **Pure math (`src/features/product/magnifier-math.ts`):** Handles `object-contain` letterboxing, clamps lens strictly inside rendered image bounds on all 4 edges, caps zoom at `min(configuredZoom, naturalWidth / renderedWidth, naturalHeight / renderedHeight)`, suppresses lens if `< 1.2`. Covered by **6 Vitest unit tests** in `src/features/product/magnifier-math.test.ts`.
- **Lazy loading & touch safety:** `PdpMagnifierLens` is loaded via `next/dynamic(..., { ssr: false })` and armed ONLY after a hover-capable `pointerenter` (`pointerType !== 'touch'` and `matchMedia('(hover: hover) and (pointer: fine)').matches`). Touch emulation renders **0** `[data-pdp-magnifier-lens]` DOM nodes and downloads 0 KB of magnifier JS or zoom imagery.
- **Live Playwright verification:**
  - On `/products/panjabi`: seeded thumbnail is low-res (`363×548` vs `676px` stage -> `0.81x < 1.2`), so the resolution cap accurately suppressed the lens.
  - On `/products/cotton-panjabi-deep-test`: lens appeared (`data-magnifier-visible="true"`), `aria-hidden="true"`, `pointer-events: none`, `bgSize: 1122px 1122px`, `bgPosition` shifted from `-485.524px -317.224px` to `-550.282px -649.3px`, stayed clamped at edges, hid on `pointerleave` (`"false"`) and on thumbnail switch (`"false"`), with **0 CSP violations**.

---

## 5. Bundle, Quality, Security & Accessibility Verification

| Check | Result |
|---|---|
| `npm run typecheck` | PASS (0 errors) |
| `npm run lint` | PASS (0 errors, 0 warnings) |
| `npm run test` (Vitest) | PASS — **20 test files, 74 tests** (including 6 new `magnifier-math.test.ts` tests) |
| `npm run build` | PASS (Next.js 16.5.3 Turbopack, 24 routes) |
| First Load JS (`bundle:report`) — `/` | `232.0 KB` gzip (**+0.0 KB** delta) |
| First Load JS (`bundle:report`) — `/products` | `232.1 KB` gzip (**+0.0 KB** delta — CSS-only ProductCard) |
| First Load JS (`bundle:report`) — `/products/[slug]` | `236.2 KB` gzip (**+0.4 KB** vs `235.8 KB` baseline — well under `~1 KB` budget) |
| Lazy magnifier chunk (`2_pbsl6w0rzh3.js`) | `1.64 KB` gzip (`3.61 KB` raw), loaded only on first desktop hover |
| CSP `securitypolicyviolation` count | **0** across all desktop/mobile/magnifier checks |
| Axe (`serious` / `critical`) | **0** on PDP (`0` total violations), **0** on `/products` |
| Web storage tokens (`localStorage` / `sessionStorage`) | **0** |

---

## 6. Screenshots (`docs/reports/screenshots/11/`)

- `pdp-before-1280x720.png`, `pdp-before-1440x900.png` — BEFORE baseline
- `pdp-after-1280x720.png`, `pdp-after-1440x900.png`, `pdp-after-1920x1080.png` — AFTER viewport-fit PDP
- `pdp-mobile-360.png`, `pdp-tablet-768.png` — Mobile & tablet regression checks
- `cards-hover-light.png`, `cards-hover-dark.png` — Product-card hover in light & Warm Espresso dark mode
- `pdp-magnifier-pos1.png`, `pdp-magnifier-pos2.png` — Live PDP magnifier lens at two cursor positions
