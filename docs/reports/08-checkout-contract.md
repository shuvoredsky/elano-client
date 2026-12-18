# Task 8 — Checkout & Payment Backend Contract Notes

**Date:** 2026-12-19
**Source of Truth:** `../diano-server/src/modules/{checkout,orders,payments,shipping,coupons}` + live probe against `http://127.0.0.1:5000/api/v1`.

---

## 1. Environment & Seeded Data Discovery

### SSLCOMMERZ Sandbox Credentials (`../diano-server/.env`, names & presence only)
- `SSLCOMMERZ_STORE_ID`: **SET (non-empty)**
- `SSLCOMMERZ_STORE_PASSWORD`: **SET (non-empty)**
- `SSLCOMMERZ_IS_LIVE`: **SET (non-empty)**

### Live Shipping Methods (`GET /api/v1/shipping/methods`)
Verified live against `diano-server`:
- `district=Dhaka`:
  - `methodCode`: `STD-DHK`, `methodName`: `Standard Home Delivery - Inside Dhaka`, `zoneName`: `Inside Dhaka`, `baseCharge`: `"60.00"`, `calculatedCharge`: `"60.00"`, `isFreeShipping`: `false`, `estimatedDays`: `"24-48 hours"`.
- `district=Chattogram` (Outside Dhaka):
  - `methodCode`: `STD-OUT`, `methodName`: `Courier Delivery - Outside Dhaka`, `zoneName`: `Outside Dhaka`, `baseCharge`: `"120.00"`, `calculatedCharge`: `"120.00"`, `isFreeShipping`: `false`, `estimatedDays`: `"2-4 days"`.
- Active coupons are managed in `diano-admin` (no public `GET /coupons` listing endpoint exists; coupon codes are validated server-side via `POST /checkout/sessions/:id/coupon`).

---

## 2. Endpoint Inventory & Real Shapes

All storefront browser requests go through `/api/proxy/*` (same-origin BFF) which forwards HttpOnly `diano_cart_token` and `diano_checkout_secret` cookies (`Path=/api/proxy`) and `Authorization: Bearer <token>` when authenticated.

### A. Checkout Sessions (`/checkout/sessions`)
- **`POST /checkout/sessions`** (optional auth; requires `diano_cart_token` cookie for guests):
  - Creates (or resumes active) checkout session from the current cart.
  - Sets HttpOnly `diano_checkout_secret` cookie (2-hour TTL, relayed by BFF with `Path=/api/proxy`).
  - Response `201`: `{ success: true, data: CheckoutSessionSummaryDto }`:
    ```json
    {
      "sessionId": "chk_...",
      "status": "ACTIVE",
      "isGuest": true,
      "expiresAt": "2026-12-19T...",
      "lastActivityAt": "2026-12-19T...",
      "lastCompletedStep": null,
      "items": [
        {
          "variantId": "...",
          "name": "Size 30",
          "sku": "SKU-985377",
          "price": "2520.00",
          "quantity": 1,
          "lineTotal": "2520.00",
          "thumbnailUrl": null
        }
      ],
      "customerInfo": null,
      "shippingAddress": null,
      "deliveryMethod": null,
      "paymentMethod": {
        "selected": null,
        "availableProviders": ["COD", "SSLCOMMERZ"]
      },
      "totals": {
        "subtotal": "2520.00",
        "shippingCharge": "0.00",
        "discount": "0.00",
        "tax": "0.00",
        "grandTotal": "2520.00"
      }
    }
    ```
- **`GET /checkout/sessions/:id`** (auth or `diano_checkout_secret`): returns `CheckoutSessionSummaryDto`.
- **`PATCH /checkout/sessions/:id/customer-info`**:
  - Body (`.strict()`): `{ name (2..100), phone (/^(?:\+8801|8801|01)[3-9]\d{8}$/), email? (valid email or ""), consentForRecovery? (boolean, default false) }`.
  - Returns updated `CheckoutSessionSummaryDto`.
- **`PATCH /checkout/sessions/:id/shipping-info`**:
  - Body (`.strict()`): `{ address (5..255), district (2..100), area (2..100) }`.
  - Returns updated `CheckoutSessionSummaryDto` (server recalculates zone/shipping charge if method selected).
- **`PATCH /checkout/sessions/:id/delivery-method`**:
  - Body (`.strict()`): `{ code (min 2) }`.
  - Returns updated `CheckoutSessionSummaryDto` with recalculated `totals.shippingCharge` & `totals.grandTotal`.
- **`PATCH /checkout/sessions/:id/payment-method`**:
  - Body (`.strict()`): `{ provider: "COD" | "SSLCOMMERZ" }`.
  - Returns updated `CheckoutSessionSummaryDto`.
- **`POST /checkout/sessions/:id/events`**:
  - Body (`.strict()`): `{ type: "CHECKOUT_STARTED" | "CUSTOMER_INFO_ENTERED" | "SHIPPING_INFO_ENTERED" | "PAYMENT_METHOD_SELECTED" | "CHECKOUT_STEP_COMPLETED" | "CHECKOUT_ABANDONED" | "ORDER_PLACED", metadata?: { step?, method?, deviceCategory? } }`.
  - Exists on backend; rate-limited 120/min.

### B. Shipping Methods (`GET /shipping/methods`)
- Query params: `district?`, `subtotal?` (Decimal string), `totalWeightKg?`, `hasFreeShippingProducts?`, `deliveryMethodCode?`.
- Response `200`: `{ success: true, data: ShippingMethodOptionDto[] }` where each item has `{ zoneId, zoneName, methodId, methodName, methodCode, baseCharge, calculatedCharge, isFreeShipping, estimatedDays }`.

### C. Checkout Coupons
- **`POST /checkout/sessions/:id/coupon`**:
  - Body: `{ code: string }`.
  - Response `200`: `{ success: true, data: { couponCode, discountAmount, ... } }` (client then re-fetches `GET /checkout/sessions/:id` so `totals` stay 100% server-authoritative).
  - Errors: `400` invalid/expired/inactive/minimum-spend/usage-limit/already-used.
- **`DELETE /checkout/sessions/:id/coupon`**:
  - Response `200`: `{ success: true, message: "Coupon removed successfully from checkout session" }`.

### D. Orders (`POST /orders`)
- Required header: **`Idempotency-Key`** (UUID per submit attempt; same key on network retry returns `200` idempotent replay; new key after any checkout input edit).
- Body: `{ checkoutSessionId, customerNotes? (max 500) }`.
- Guest ownership: `/api/proxy/[...path]` injects `guestSecretToken` server-side from HttpOnly `diano_checkout_secret` cookie (stripping any client-supplied value).
- Response: `201` (new order) or `200` (idempotent replay) with `{ success: true, data: { id, orderNumber, status, paymentStatus, paymentMethod, subtotal, shippingCharge, discount, tax, grandTotal, items, ... } }`.
- Errors: `400` missing step/session expired/out of stock, `409` idempotency conflict or stock race, `401` expired auth token.

### E. Payments (`/payments/*`)
- **`POST /payments/initiate`** (SSLCOMMERZ only; COD does NOT call initiate):
  - Body: `{ orderId }`.
  - **CRITICAL REAL-CODE FINDING (`payments.service.ts:53-56`):** For guest orders, `initiatePayment` checks `dto.guestToken` in the JSON body (`customerSnapshot?.guestToken === dto.guestToken || actorContext.guestToken === dto.guestToken`). Therefore `/api/proxy/[...path]` MUST inject `guestToken` into the JSON body of `POST /payments/initiate` server-side from `diano_checkout_secret` (in addition to setting `x-guest-token` header).
  - Response `200`: `{ success: true, data: { paymentId, transactionId, gatewayUrl } }`.
  - Retry support: **YES** — `payments.service.ts:94-123` explicitly allows re-calling `POST /payments/initiate` when all previous attempts are `FAILED`, `CANCELLED`, or `EXPIRED` (and re-reserves stock atomically!).
- **SSLCOMMERZ Redirect & IPN Flow (`payments.service.ts:196-310`):**
  1. Browser redirects to server-returned `https://...` `gatewayUrl`.
  2. SSLCOMMERZ POSTs to backend `/api/v1/payments/sslcommerz/{success,fail,cancel}` (and async `/ipn`).
  3. On `success`, backend verifies via SSLCOMMERZ Order Validation API (`val_id`, amount, currency, `tran_id`) before transitioning to `PAID`.
  4. Backend 302-redirects browser to `${FRONTEND_URL}/payment/result?orderId=<id>&status=<success|fail|cancel|failed>&tranId=<tranId>`.
  5. Frontend `/payment/result` **ignores query-string status** and ALWAYS calls `GET /api/proxy/payments/:orderId/status` (bounded polling if `PENDING`/`PROCESSING`).
- **`GET /payments/:orderId/status`**:
  - Auth: logged-in owner OR guest `x-guest-token` header (injected server-side by `/api/proxy` from `diano_checkout_secret`).
  - Response `200`: `{ success: true, data: { orderId, orderStatus, paymentStatus, payments: [...] } }`.

---

## 3. Explicitly Non-Existent Endpoints (Do NOT Invent)
- No BD districts / upazilas dropdown endpoint (free-text `district` and `area` inputs).
- No public coupons listing endpoint.
- No separate retry-payment endpoint (re-calling `POST /payments/initiate` IS the backend's retry mechanism).
- No client-side card/wallet tokenization endpoints (only `COD` and `SSLCOMMERZ`).
