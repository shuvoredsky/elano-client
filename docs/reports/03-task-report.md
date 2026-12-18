# Task 3 of 10 — Design System & Layout Shell Report (`03-task-report.md`)

**Date:** 2026-12-18  
**Branch:** `main`  
**Remote:** `https://github.com/shuvoredsky/elano-client.git`

---

## 1. Commits Table (All Pushed to `origin/main`)

| Section | Commit Hash | Message | Key Files |
| --- | --- | --- | --- |
| Section 1 | `44417c8` | `chore(next): configure image hosts and basic security headers` | `next.config.ts` |
| Section 2 | `259e1c1` | `feat(theme): add design tokens, fonts and dark mode` | `src/styles/theme.css`, `src/app/globals.css`, `src/lib/i18n/strings.ts`, `src/components/common/{theme-provider,theme-toggle}.tsx`, `src/app/layout.tsx` |
| Section 3 | `450442d` | `feat(ui): add base primitives and common components` | `src/components/ui/*`, `src/components/common/{container,section-header,price-block,rating-stars,safe-image,empty-state,visually-hidden}.tsx` |
| Section 4 | `f443568` | `feat(shell): add cached site-config, banners and category fetchers` | `src/features/shell/{types,category-tree,category-tree.test,api}.ts` |
| Section 5 | `607c9e8` | `feat(layout): add announcement bar and responsive header with lazy mega-menu` | `src/components/layout/{announcement-bar,mega-menu-panel,desktop-nav,mobile-drawer,header-actions,header}.tsx` |
| Section 6 | `dcad520` | `feat(layout): add footer and mobile bottom navigation` | `src/components/layout/{footer,mobile-bottom-nav}.tsx` |
| Section 7 | `2695816` | `feat(layout): wire route-group layouts, error and loading states` | `src/components/layout/{storefront-shell,checkout-header}.tsx`, `src/app/(public|shop|account|auth)/layout.tsx`, `src/app/(public)/{page,dev/design-system/page}.tsx`, `src/app/{not-found,error,loading}.tsx` |
| Section 8a | *(bundle/CSS fix)* | `fix(shell): restore Tailwind v4 Turbopack loader and split safe-url from DOMPurify` | `next.config.ts`, `src/lib/security/{url,index}.ts`, `src/components/common/safe-image.tsx`, `src/components/layout/{announcement-bar,footer,header-actions}.tsx`, `src/features/shell/api.ts` |
| Section 8b | *(docs)* | `docs(shell): add task 3 report and screenshots` | `docs/reports/03-task-report.md`, `docs/reports/screenshots/03/*.png` |

---

## 2. Real Live Backend Shapes Captured in Step 0 (`diano-server` on port 5000 via `/api/proxy/*`)

All 4 endpoints returned **`200 OK`**:
- **`GET /api/proxy/public/site-config`:** `{ success, statusCode, message, data: { storeName, tagline, logo, favicon, phone, email, address, socialLinks: { facebook, instagram, ... }, seoDefaults: { titleTemplate, description }, contact: { supportPhone, ... } } }`
- **`GET /api/proxy/public/banners?placement=ANNOUNCEMENT_BAR`:** `{ success, statusCode, message, data: [] }` (empty array when no active announcement banner; `AnnouncementBar` cleanly renders nothing).
- **`GET /api/proxy/categories`:** `{ success, statusCode, message, data: [{ id, name, slug, description, image, parentId, specificationTemplate, isFeatured, isActive, sortOrder, depth, productCount, _count, children: [...] }] }`
- **`GET /api/proxy/public/pages`:** `{ success, statusCode, message, data: [{ slug, title, type }] }` (e.g. `[{ slug: "about-us", title: "About Us", type: "ABOUT" }]`).

---

## 3. Quality Gates, First Load JS & Accessibility

- **`npm run typecheck`:** PASS (`0` errors)
- **`npm run lint`:** PASS (`0` errors, `0` warnings)
- **`npm test` (Vitest):** **5 files, 16 passed, 0 failed**
- **`npm run build`:** PASS (`6.2s` Turbopack compile, **0 CSS warnings**)
- **First Load JS (Gzip) Table:**

| Route | Shared Root (Next 16.5 + React 19) | App-Only Initial JS | Total Initial JS Gzip | Note (>150 KB flag) |
| --- | ---: | ---: | ---: | --- |
| `/` (`/(public)/page`) | `168.8 KB` | **`52.7 KB`** | `221.5 KB` | **FLAG (>150 KB):** Next.js 16.5 + React 19 shared framework root alone is `168.8 KB` gzip; app-only shell JS was slashed `-151.2 KB` (from `203.9 KB` → `52.7 KB`) by splitting `isSafeUrl` out of `isomorphic-dompurify` and removing `axios` from header count fetch. |
| `/dev/design-system` | `168.8 KB` | `59.3 KB` | `228.1 KB` | Dev-only (`notFound()` in production) |
| `/_not-found` | `168.8 KB` | `4.8 KB` | `173.5 KB` | Minimal static fallback |

- **Responsive Overflow Audit (`360`, `768`, `1024`, `1440` × light & dark):** **`0px` horizontal overflow** on all 8 viewport/theme combinations.
- **Axe Accessibility Audit (`/dev/design-system`):** **`0` serious/critical violations** in both **light** and **dark** modes.
- **Screenshots Saved:** `docs/reports/screenshots/03/{shell-360-light,shell-360-dark,shell-1440-light,shell-1440-dark,design-system-1440-light,design-system-1440-dark}.png`.

---

## 4. Where the Shell Differs from Reference Images & Gaps Applied

1. **Newsletter bar & App-download block omitted** from Footer (no backend endpoints, per Task 1 audit).
2. **Payment strip:** Replaced Visa/Mastercard/PayPal/Apple Pay/Shop Pay badges with real Bangladesh payment methods text: **`Cash on Delivery (COD) · SSLCOMMERZ (Cards, bKash, Nagad)`**.
3. **Hardcoded legal text omitted:** Footer links dynamically to real CMS pages from `GET /api/v1/public/pages` (`/pages/[slug]`).
4. **Search:** Clean inline toggle + `GET /search?q=` submit (no fake autocomplete dropdown).
5. **Warm Espresso Dark Mode added:** Reference images are light-only; we added an accessible `ThemeToggle` in the header (`defaultTheme="light"`).
6. **Mobile-first navigation added:** Reference images are desktop-only; we added a lazy-loaded `Sheet` category drawer (`< lg`) and fixed `MobileBottomNav` (`< md`, hidden on checkout & auth routes).

---

## 5. Open Questions Before Task 4 (Home Page)

1. For the Home page hero (`HOME_HERO` banner), when `diano-server` has **0 active hero banners**, should we hide the hero block cleanly (keeping sections & featured products immediately visible) or display a minimal typographic store header using `siteConfig.tagline`?
2. Should the Home page's circular category strip show only top-level categories (`depth === 1`) up to 7–8 items (matching the reference)?
