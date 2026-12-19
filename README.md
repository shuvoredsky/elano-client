# DIANO Customer Storefront (`diano-client`)

Customer-facing e-commerce storefront for the **DIANO** platform (Bangladesh market: BDT ৳ Decimal strings, `Asia/Dhaka` timezone, Bangla + English typography). Connects exclusively to `diano-server` (`/api/v1`) and is managed via `diano-admin`.

## Tech Stack
- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict + `noUncheckedIndexedAccess` + `noImplicitOverride`)
- **Styling:** Tailwind CSS v4, custom warm-editorial design tokens (`src/styles/theme.css`), `next-themes` (Light + Warm Espresso Dark), shadcn/ui primitives
- **Fonts:** Cormorant Garamond (headings), Plus Jakarta Sans (body), Hind Siliguri (Bangla) via `next/font/google`
- **Data & State:** TanStack Query v5 (server state), Zustand (auth session in memory + mini-cart/drawer UI state), native `fetch` through same-origin Next.js BFF routes
- **Forms:** React Hook Form + Zod (`useZodForm` kit with focus-first-invalid, `aria-invalid`, server error mapping)
- **Realtime:** Lazy `socket.io-client` strictly scoped to `/account/orders/[id]` and `/account/notifications`
- **Testing:** Vitest + Testing Library (unit/component), Playwright + `@axe-core/playwright` (live E2E & accessibility)

## Prerequisites
- Node.js 20+ (tested on Node 26)
- Running `diano-server` instance (default `http://localhost:5000`)

## Setup
```bash
npm install
cp .env.example .env.local
# Edit .env.local with your local API_BASE_URL and NEXT_PUBLIC_SITE_URL
npm run dev
```

## Environment Variables (`.env.example`)
| Variable | Scope | Description |
| :--- | :--- | :--- |
| `API_BASE_URL` | Server-only | Direct base URL of `diano-server` (e.g. `http://localhost:5000`). Never exposed to browser. |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical storefront URL (e.g. `http://localhost:3000` or `https://diano.com.bd`). |
| `NEXT_PUBLIC_APP_NAME` | Public | Display name fallback (`DIANO`). |
| `NEXT_PUBLIC_SOCKET_URL` | Public (optional) | Backend origin for lazy Socket.IO realtime on `/account/orders/[id]` & `/account/notifications`. |
| `NEXT_PUBLIC_IMAGE_HOSTS` | Public (optional) | Comma-separated HTTPS image CDN hostnames allowed by `next/image` and CSP `img-src` (default `res.cloudinary.com`). |
| `CSP_REPORT_ONLY` | Server-only (optional) | Set `1` to emit `Content-Security-Policy-Report-Only`; default `0` enforces CSP. |

## Scripts
- `npm run dev` — Start dev server on port 3000
- `npm run build` — Production build (`next build`)
- `npm run start` — Start production server on port 3000
- `npm run typecheck` — `next typegen && tsc --noEmit`
- `npm run lint` — ESLint (0 warnings policy)
- `npm test` — Vitest unit & component suite
- `npm run test:e2e` — Live Playwright E2E suite (`E2E_BASE_URL=http://localhost:3099`, `E2E_ORDERS_ENABLED=1` once `diano-server` `POST /orders` is patched)
- `npm run bundle:report` — Standardized First Load JS (gzip) report per route
- `npm run gen:api` — Regenerate `src/types/api.d.ts` from `../diano-server/openapi.json`
- `npm run format` — Format with Prettier + Tailwind class sorting

## Project Structure
```text
src/
  app/
    (public)/     # SSR/ISR storefront: /, /products, /categories/[...slug], /search, /track-order, /pages/[slug]
    (shop)/       # /cart, /wishlist, /payment/result
    (checkout)/   # Distraction-free /checkout & /checkout/confirmation
    (account)/    # Protected CSR /account, /account/orders, /account/orders/[id], /account/notifications, /account/addresses, /account/security
    (auth)/       # /login, /register, /forgot-password, /reset-password, /verify-email
    api/auth/     # BFF auth endpoints (HttpOnly refresh cookie Path=/api/auth)
    api/proxy/    # BFF allowlisted API proxy (HttpOnly guest cookies Path=/api/proxy)
  components/     # ui/ (shadcn), layout/ (header, footer, nav), common/, form/
  features/       # home, catalog, product, cart, wishlist, checkout, auth, account, orders, notifications, cms, shell
  lib/            # api/, money/, date/, security/, errors/, realtime/, seo/
  stores/         # auth-store (in-memory token), ui-store (drawer state)
e2e/              # Live Playwright E2E specs
docs/             # ARCHITECTURE.md, SECURITY.md, DEPLOYMENT.md, MANUAL-QA.md, FINAL-PLAN.md, reports/
```

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [Security & CSP](docs/SECURITY.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Manual QA Checklist](docs/MANUAL-QA.md)
- [Final Plan & Backlog](docs/FINAL-PLAN.md)
