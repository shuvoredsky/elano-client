# Manual QA Checklist (`diano-client`)

Items that automated Playwright E2E cannot safely or fully cover without manual/external interaction:

## 1. Pre-Launch Backend Fix Verification
- [x] `diano-server` `POST /api/v1/orders` session lookup patched — live COD order, idempotency (`201 -> 200`), `/account/orders` list/detail/timeline, `%PDF` invoice download, `ConfirmDialog` cancel, and valid `/track-order` **verified live** in Task 10b.
- [ ] Fix `diano-server` `POST /api/v1/payments/initiate` `409` on fresh `SSLCOMMERZ` orders (see `docs/reports/10-server-findings.md` §2) so online payment initiation can be verified live.

## 2. SSLCOMMERZ Sandbox Payment End-to-End
- [ ] Confirm `SSLCOMMERZ_IS_LIVE=false` in `diano-server/.env` and verify the Store ID is a sandbox merchant account.
- [ ] Place an SSLCOMMERZ order on `/checkout`, get redirected to `sandbox.sslcommerz.com`, and complete **Success**, **Fail**, and **Cancel** flows using SSLCOMMERZ sandbox test buttons.
- [ ] Verify `/payment/result` displays the exact server status (`Payment Confirmed` / `Payment Failed` / `Payment Cancelled`), and that manually editing `?status=success` on a failed order still renders `Payment Failed`.
- [ ] Click `"Try Payment Again"` on a failed/cancelled order and confirm a new sandbox session opens cleanly.

## 3. Auth Email Flows & Account Lifecycle
- [ ] Register a new customer and open the real verification link from email/dev logs -> verify `/verify-email?token=...` succeeds.
- [ ] Trigger `/forgot-password`, open the real reset link -> complete `/reset-password?token=...` -> log in with the new password.
- [ ] Test `"Sign Out All Devices"` on `/account/security` across two browsers and confirm the second browser is logged out on next refresh.
- [ ] Test `"Delete Account"` on `/account/security` on a throwaway test user and confirm account is deleted and redirected home.

## 4. Admin-Triggered Realtime & CMS Pages
- [ ] Publish `privacy-policy`, `terms`, `return-policy`, and `shipping-policy` in `diano-admin` -> verify they appear in the Footer, `/sitemap.xml`, `/pages/[slug]`, and the conditional legal link line on `/register` and `/checkout`.
- [ ] Open `/account/orders/[id]` and `/account/notifications` in one browser with `NEXT_PUBLIC_SOCKET_URL` configured, update that order's status in `diano-admin`, and confirm the storefront updates live via Socket.IO refetch.
- [ ] Mark a test order `DELIVERED` in `diano-admin`, then test submitting a customer return request on `/account/orders/[id]`.
- [ ] Verify transactional emails (order placed, confirmed, shipped, delivered, cancelled) render cleanly in inbox.
