# `diano-server` Findings (For Server Owner)

**Compiled:** 2026-12-19 (`diano-server` was kept strictly read-only throughout Tasks 1–10).

---

## 1. RESOLVED (2026-12-19): `POST /api/v1/orders` Session Lookup
- Patched in `diano-server/src/modules/orders/orders.repository.ts:350,452` to match `{ OR: [{ id }, { sessionId }] }`.
- Live COD order creation, idempotency replay (`201 -> 200`), order history/detail, `%PDF` invoice, `ConfirmDialog` cancel, and valid `/track-order` are now **VERIFIED LIVE**.

---

## 2. NEW Blocker Discovered in Task 10b: `POST /api/v1/payments/initiate` Returns `409` on Fresh SSLCOMMERZ Orders
- **Endpoint:** `POST /api/v1/payments/initiate` (`{ "orderId": "<new SSLCOMMERZ orderId>" }`)
- **Actual Response:** `409 Conflict` — `"A payment attempt is already active for this order. Please complete or cancel it before retrying."`
- **Root Cause:** `POST /api/v1/orders` (`orders.repository.ts:532`) pre-creates a placeholder `Payment` row in `PENDING` status inside the order transaction. Immediately afterward, when the storefront calls `POST /api/v1/payments/initiate`, `payments.service.ts` detects that existing `PENDING` payment row and rejects initiation with `409`.
- **Suggested Fix (in `diano-server`):** Either do NOT pre-create an uninitiated `Payment` row during `POST /orders` for `SSLCOMMERZ`, or have `payments.service.ts` only treat `PENDING`/`PROCESSING` payments that already have a `transactionId` / `gatewayUrl` (or reuse the uninitiated placeholder row) as an active attempt.

---

## 3. Non-Blocking Contract Differences & Backend Feature Gaps

| Area | Current Backend Behavior | Impact / Suggested Enhancement |
| :--- | :--- | :--- |
| Notifications unread count | `GET /api/v1/notifications` returns top-level `pagination.unreadCount`; no dedicated `/unread-count` endpoint. | Client polls `GET /notifications?page=1&limit=1` (throttled). Optional: add `GET /notifications/unread-count`. |
| Customer orders filter | `GET /api/v1/orders` accepts only `page` & `limit` (no `status` filter). | Client omits status filter on `/account/orders`. |
| Public order tracking | `POST /api/v1/orders/track` requires `orderNumber` + BD `phone`, returns summary only (no timeline array, no email option). | Client renders exact returned fields only. |
| CMS `banner-ref` block | No public `GET /api/v1/public/banners/:id` endpoint exists. | Client safely skips `banner-ref` blocks. |
| Auth resend verification | No `POST /api/v1/auth/resend-verification` endpoint. | Client omits resend button. |
| BD districts list | No `/shipping/districts` endpoint. | Client uses free-text district/area inputs. |
| Local `/uploads/...` media | Some seed/settings records return relative `/uploads/...` paths instead of absolute Cloudinary URLs. | Ephemeral disk on hosted deploys; migrate all uploads to Cloudinary absolute HTTPS URLs. |
