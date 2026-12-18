# DIANO Customer Storefront (`diano-client`)

Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4 customer storefront for the DIANO e-commerce platform (Bangladesh market: BDT `৳`, `Asia/Dhaka` timezone, Bangla + English typography).

Connects exclusively to `../diano-server` (`/api/v1`) and is managed by `../diano-admin`.

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run gen:api
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev` — Start development server on port `3000`
- `npm run build` — Production build
- `npm run start` — Start production server on port `3000`
- `npm run lint` — ESLint check
- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`)
- `npm test` — Vitest unit tests
- `npm run test:e2e` — Playwright E2E tests
- `npm run format` — Format with Prettier + Tailwind plugin
- `npm run gen:api` — Regenerate `src/types/api.d.ts` from `../diano-server/openapi.json`

## Environment Variables

See `.env.example` for required variable names (`API_BASE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_NAME`). Never commit `.env.local` or secrets.

## Documentation

- `docs/reports/01-ui-audit.md` — Reference UI audit & backend gap mapping
- `docs/reports/01-setup-report.md` — Task 1 setup report
