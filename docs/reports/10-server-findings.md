# `diano-server` Findings (For Server Owner)

**Compiled:** 2026-12-19 (`diano-server` was kept strictly read-only throughout Tasks 1–10).

---

## 1. Critical Blocker: `POST /api/v1/orders` Always Returns `404 Checkout session not found`

- **Endpoint:** `POST /api/v1/orders`
- **Request:** `{ "checkoutSessionId": "<sessionId returned by POST /checkout/sessions>", "guestSecretToken": "<injected by BFF>" }` with `Idempotency-Key` header.
- **Actual Response:** `404 Not Found` — `{ "success": false, "statusCode": 404, "message": "Checkout session not found" }`.
- **Expected Behavior:** `201 Created` (new order) or `200 OK` (idempotent replay) when `checkoutSessionId` matches the `sessionId` returned by `POST /api/v1/checkout/sessions`.
- **Root Cause (File:Line Evidence):**
  - `src/modules/checkout/checkout.service.ts:60-61` (`formatSessionSummary`): returns ONLY `sessionId: session.sessionId` (32-char random hex) and never exposes `session.id` (Prisma CUID).
  - `src/modules/orders/orders.repository.ts:350-352`: queries `prisma.checkoutSession.findUnique({ where: { id: input.checkoutSessionId } })` (Prisma CUID primary key) instead of `sessionId`.
- **Suggested Fix:**
  ```ts
  const session = await prisma.checkoutSession.findFirst({
    where: {
      OR: [{ id: input.checkoutSessionId }, { sessionId: input.checkoutSessionId }],
    },
  });
  ```
- **Verification After Fix:** Run `E2E_ORDERS_ENABLED=1 npm run test:e2e` in `diano-client` to execute all gated order, idempotency, invoice PDF, cancel, tracking, and SSLCOMMERZ sandbox E2E specs live.

---

## 2. Non-Blocking Contract Differences & Backend Feature Gaps

| Area | Current Backend Behavior | Impact / Suggested Enhancement |
| :--- | :--- | :--- |
| Notifications unread count | `GET /api/v1/notifications` returns top-level `pagination.unreadCount`; no dedicated `/unread-count` endpoint. | Client polls `GET /notifications?page=1&limit=1` (throttled). Optional: add `GET /notifications/unread-count`. |
| Customer orders filter | `GET /api/v1/orders` accepts only `page` & `limit` (no `status` filter). | Client omits status filter on `/account/orders`. |
| Public order tracking | `POST /api/v1/orders/track` requires `orderNumber` + BD `phone`, returns summary only (no timeline array, no email option). | Client renders exact returned fields only. |
| CMS `banner-ref` block | No public `GET /api/v1/public/banners/:id` endpoint exists. | Client safely skips `banner-ref` blocks. |
| Auth resend verification | No `POST /api/v1/auth/resend-verification` endpoint. | Client omits resend button. |
| BD districts list | No `/shipping/districts` endpoint. | Client uses free-text district/area inputs. |
| Local `/uploads/...` media | Some seed/settings records return relative `/uploads/...` paths instead of absolute Cloudinary URLs. | Ephemeral disk on hosted deploys; migrate all uploads to Cloudinary absolute HTTPS URLs. |
