# Task 10 Baseline Measurements (`diano-client`)

**Date:** 2026-12-19  
**Pre-flight Git Check:** `origin = https://github.com/shuvoredsky/elano-client.git`, `491c75c` confirmed on `origin/main`, clean working tree (`## main...origin/main`).

---

## 1. Live `POST /orders` Smoke Check (Decision 1)

Executed against live `diano-server` (`http://localhost:5000`) via `/api/proxy/*` (`next start` on `http://localhost:3099`):
- `POST /api/proxy/checkout/sessions`: **`201 Created`** (`sessionId` returned)
- 4 × `PATCH /api/proxy/checkout/sessions/:sessionId/*`: **`200 OK`**
- `POST /api/proxy/orders` (with valid `Idempotency-Key` header & server-injected `guestSecretToken`): **`404 Not Found`** — `"Checkout session not found"`
- Verified in `../diano-server/src/modules/orders/orders.repository.ts:350-352`: still queries `where: { id: input.checkoutSessionId }` (unpatched by server owner).
- **Consequence (Decision 1):** Order-dependent live E2E specs will be written in full and gated behind `E2E_ORDERS_ENABLED=1` (skipped with explicit reason otherwise). All non-order live E2E specs run against live `diano-server`.

---

## 2. Baseline First Load JS (Standardized `<script src="/_next/static/...">` Gzipped)

| Route | Status | Initial JS (KB) | Chunks | Decision 5 Target |
| :--- | :---: | ---: | ---: | :--- |
| `/` | 200 | **247.6** | 16 | `<= ~235 KB` |
| `/products` | 200 | **232.0** | 15 | Must not grow (`<= 232.0 KB`) |
| `/products/panjabi` | 200 | **235.8** | 16 | — |
| `/cart` | 200 | **234.9** | 15 | — |
| `/login` | 200 | **283.0** | 18 | — |
| `/track-order` | 200 | **302.0** | 20 | `<= ~283 KB` |
| `/checkout` | 200 | **301.1** | 19 | `<= ~290 KB` |
| `/checkout/confirmation` | 200 | **222.3** | 14 | — |
| `/payment/result` | 200 | **266.8** | 17 | — |
| `/account/orders` | 200 | **283.0** | 18 | Must not grow (`<= 283.0 KB`) |
| `/account/orders/sample-id` | 200 | **283.0** | 18 | Must not grow (`<= 283.0 KB`) |
| `/account/notifications` | 200 | **283.0** | 18 | Must not grow (`<= 283.0 KB`) |
| `/pages/about-us` | 200 | **228.5** | 15 | — |

### Top Chunk Contributors Identified for Section 3 Trim
- **`/` (`247.6 KB`):** `react-dom` + Next runtime (`154.8 KB`), `base-ui` (`14.3 KB`), `date-fns` (`8.9 KB` — pulled by countdown/date helpers), `react-query` (`8.8 KB`).
- **`/track-order` (`302.0 KB`):** `zod` (`30.0 KB` + `15.6 KB`), `base-ui` (`12.0 KB`), `sonner` (`9.5 KB` — pulled eagerly via `use-zod-form.ts`), `date-fns` (`8.9 KB`).
- **`/checkout` (`301.1 KB`):** `zod` (`30.0 KB` + `15.6 KB`), `sonner` (`9.5 KB` via `use-zod-form.ts`), `base-ui` (`10.6 KB`), `react-query` (`8.8 KB`).
- **`/payment/result` (`266.8 KB`):** `zod` (`30.0 KB` — pulled unnecessarily because `checkout/api.ts` imports `checkout/schemas.ts` which mixes form Zod schemas with response parsers).

---

## 3. Baseline Mobile Lab Metrics (390×844, 4× CPU Throttle, Slow 4G)

| Route | LCP (ms) | CLS | TBT Proxy (ms, Long Tasks > 50ms) |
| :--- | ---: | ---: | ---: |
| `/` | 1392 | 0.0000 | 653 |
| `/products` | 1384 | 0.0000 | 701 |
| `/products/panjabi` | 1440 | 0.0001 | 906 |
| `/cart` | 1480 | 0.0000 | 328 |
| `/checkout` | 1148 | 0.0000 | 457 |
