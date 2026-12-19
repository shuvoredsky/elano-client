# Task 9 Backend Contract Notes (`diano-server`, Read-Only)

**Verified:** 2026-12-19 against `../diano-server/src/modules/{orders,returns,notifications,pages}` and `../diano-server/src/sockets/socket.server.ts`.  
All client calls go through same-origin `/api/proxy/*` (except SSR CMS pages which use `serverFetch` direct to `API_BASE_URL` and Socket.IO which connects to the backend origin with in-memory JWT).

---

## 1. Customer Orders (`/api/v1/orders`)

| Method & Path | Auth | Params / Body | Real Response Shape | Notes / Constraints |
| :--- | :--- | :--- | :--- | :--- |
| `GET /orders` | Bearer JWT | `?page=1&limit=20` | `{ success, message, data: OrderEntity[], meta: { page, limit, totalItems, totalPages, hasNextPage, hasPrevPage } }` | **No status filter** on customer endpoint (`orders.controller.ts:82-103`). Only admin `/admin/orders` supports `status`/`search`. |
| `GET /orders/:id` | Bearer JWT | `:id` (order CUID) | `{ success, message, data: OrderEntity }` | IDOR-protected (`orders.service.ts:161-163`): returns `403` for foreign orders, `404` for unknown. Client maps both to `notFound()` to avoid revealing existence. |
| `POST /orders/:id/cancel` | Bearer JWT | `{ reason?: string }` (max 500) | `{ success, message, data: OrderEntity }` | Eligible **ONLY** when `order.status === 'PENDING' && order.paymentMethod === 'COD'` (`orders.service.ts:426-430`). Returns `400` if no longer cancellable. |
| `GET /orders/:id/invoice` | Bearer JWT | `:id` | Binary `application/pdf` buffer (`Content-Disposition: inline; filename="..."`) | IDOR-protected. `/api/proxy/[...path]` streams `upstream.body` directly without text buffering. |
| `POST /orders/track` | Public | `{ orderNumber: string (min 5), phone: BD regex }` | `{ success, message, data: { orderNumber, status, placedAt, itemCount, totalAmount, shippingDistrict } }` | Rate-limited **30 req/min** (`orders.routes.ts:25-34`), returns `429`. Neutral `404` for both unknown order and phone mismatch (`orders.service.ts:488-495`). **No timeline array** returned for public tracking. |

### `OrderEntity` Key Fields (`orders.repository.ts:123-207`)
- `id`, `orderNumber`, `status` (`PENDING | CONFIRMED | PROCESSING | PACKED | SHIPPED | DELIVERED | CANCELLED | RETURNED | REFUNDED`)
- Money (all **Decimal strings**): `subtotal`, `discountTotal`, `shippingTotal`, `taxTotal`, `grandTotal`
- Payment: `paymentStatus` (`PENDING | PROCESSING | COMPLETED | FAILED | CANCELLED | REFUNDED | PARTIALLY_REFUNDED`), `paymentMethod` (`COD | SSLCOMMERZ`), `payments[]` (`id`, `provider`, `status`, `amount`, `currency`, `transactionId`, `paidAt`, `createdAt`)
- Snapshots: `shippingAddressSnapshot` (`{ address, district, area, zoneName? }`), `customerSnapshot` (`{ name, phone, email?, isGuest }`)
- `items[]`: `{ id, variantId, productId, productName, sku, quantity, unitPrice, lineTotal, ... }` (note `costPrice` is masked to `null`)
- `statusHistory[]`: `{ id, fromStatus, toStatus, note, createdAt }` (ordered `asc`)
- `orderNotes[]`: `{ id, note, isCustomerVisible, createdAt }` (display only `isCustomerVisible === true`)
- Timestamps: `placedAt`, `deliveredAt`, `cancelledAt`, `createdAt`, `updatedAt`

### Pending SSLCOMMERZ Retry on Order Detail
- `POST /payments/initiate` (`{ orderId }`) exists and allows re-initiating SSLCOMMERZ when `paymentMethod === 'SSLCOMMERZ'` and `paymentStatus` is `'PENDING' | 'FAILED' | 'CANCELLED'` and `status` is not `'CANCELLED'`.

---

## 2. Customer Returns (`/api/v1/reasons`, `/api/v1/orders/:id/returns`, `/api/v1/orders/returns/my`)

**Returns endpoints EXIST in `diano-server`** (`returns.routes.ts:9-13`, mounted at `/` in `routes/index.ts:134`):
- `GET /reasons` (Public): returns active return reasons `{ id, code, label, description? }[]`.
- `POST /orders/:id/returns` (Bearer JWT):
  - Body (`returns.validation.ts:15-28`): `{ items: [{ orderItemId: string, quantity: number (int > 0), reasonId?, reasonCode? }], reasonId?: string, customerNote?: string (max 500) }`.
  - Eligibility (`returns.service.ts:46-62`): order must be `status === 'DELIVERED'` and within `RETURN_WINDOW_DAYS` (default 7 days from `deliveredAt || updatedAt`), and requested qty `<= remainingReturnable`.
- `GET /orders/returns/my` (Bearer JWT): lists the authenticated customer's return requests (`id`, `returnNumber`, `orderId`, `status`, `items[]`, `customerNote`, `staffNote`, `createdAt`).
- Return statuses: `REQUESTED | APPROVED | REJECTED | ITEM_RECEIVED | RECEIVED | INSPECTED | REFUNDED | REPLACED | CANCELLED`.

---

## 3. Customer Notifications (`/api/v1/notifications`)

Mounted at `/api/v1/notifications` (`notifications.routes.ts:19-37`, `notifications.controller.ts:7-69`):
- `GET /notifications?page=1&limit=20` (Bearer JWT):
  - Real response: `{ success: true, data: NotificationItem[], pagination: { page, limit, total, unreadCount, totalPages } }`
  - **OpenAPI / Envelope Difference:** `pagination` (including `unreadCount`) is a top-level sibling of `data`, NOT nested under `meta`!
  - Header bell unread count: call `GET /api/proxy/notifications?page=1&limit=1` only when authenticated and read `pagination.unreadCount` (no dedicated `/unread-count` endpoint exists).
- `PATCH /notifications/:id/read` (Bearer JWT): marks one notification read.
- `PATCH /notifications/read-all` (Bearer JWT): marks all read (`{ success: true, message, count }`).

---

## 4. Socket.IO Realtime (`src/sockets/socket.server.ts`)

- **Mount:** Attached to backend HTTP server with default path `/socket.io` (CORS allows `FRONTEND_URL`, `credentials: true`).
- **Auth Handshake (`socket.server.ts:49-98`):** Pass in-memory access token via `auth: { token: accessToken }` (NEVER in query string or Web Storage). Max 5 concurrent connections/user.
- **Rooms:** Server automatically joins `user:${userId}` (`socket.server.ts:111`). Client-initiated `join`/`subscribe` events are explicitly blocked.
- **Customer Events Emitted to `user:${userId}`:**
  - `order:status`: `{ id, type: 'order:status', orderNumber, status, summary, timestamp }`
  - `payment:status`: `{ id, type: 'payment:status', paymentId, status, summary, timestamp }`
  - `notification:new`: `{ id, type: 'notification:new', notificationId, summary, template, timestamp }`
- **Client Policy:** Lazy dynamic import `import('socket.io-client')` ONLY on `/account/orders/[id]` and `/account/notifications`. On event receipt, dedupe by `event.id` and **invalidate/refetch from server** (never trust socket payloads for money or final status).

---

## 5. CMS Public Pages (`/api/v1/public/pages`)

Mounted at `/api/v1/public/pages` (`pages.routes.ts:24-28`, `pages.validation.ts:4-90`):
- `GET /public/pages`: returns published page nav items (`{ slug, title, type }[]`).
- `GET /public/pages/:slug`: returns full published page `{ id, slug, type, title, content: PageBlock[], metaTitle, metaDescription, ogImage, publishedAt, updatedAt }`. Returns `404` for unpublished/missing slugs.
- **Field Name Difference:** Block array field is **`content`** (not `blocks`).
- **System Slugs (`pages.validation.ts:4-9`):** `'privacy-policy'`, `'terms'`, `'return-policy'`, `'shipping-policy'`.
- **Supported Block Types:**
  - `{ type: 'heading', level: 1..6, text }`
  - `{ type: 'richText', html }` (MUST sanitize with `isomorphic-dompurify`)
  - `{ type: 'image', url, altText?, caption? }` (validate URL with `safeImageSrc`)
  - `{ type: 'list', items: string[], ordered?: boolean }`
  - `{ type: 'faq', items: [{ question, answer }] }`
  - `{ type: 'cta', title, subtitle?, buttonText, buttonUrl }` (validate URL with `safeHref`)
  - `{ type: 'banner-ref', bannerId }` (gracefully skipped on storefront if no single-banner-by-id public endpoint exists)
  - Unknown block types: **skipped safely** without crashing.

---

## 6. Explicit List of What Does NOT Exist in `diano-server`

- No customer status filter query param on `GET /orders` (only `page` & `limit`).
- No public timeline/history array in `POST /orders/track` (only `orderNumber`, `status`, `placedAt`, `itemCount`, `totalAmount`, `shippingDistrict`).
- No email option on `POST /orders/track` (requires `orderNumber` + BD `phone` only).
- No dedicated `GET /notifications/unread-count` endpoint (use `GET /notifications?page=1&limit=1` -> `pagination.unreadCount`).
- No public `GET /public/banners/:id` endpoint for `banner-ref` CMS blocks (skip safely).
