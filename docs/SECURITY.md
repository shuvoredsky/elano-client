# Security Policy & Architecture (`diano-client`)

## 1. Content Security Policy (CSP) & ISR Trade-Off

`diano-client` emits a strict, env-driven CSP from `next.config.ts` (`headers()`).

### Why Allowlist CSP Instead of Per-Request Nonces on Public Routes
In Next.js 16 App Router, per-request cryptographic nonces via `proxy.ts` force dynamic rendering on every matched route, disabling static generation and ISR caching for `/`, `/products`, `/categories/[...slug]`, and `/pages/[slug]`. To preserve fast ISR/static caching while maintaining strong XSS and clickjacking protection:
- `default-src 'self'`
- `base-uri 'self'`
- `object-src 'none'`
- `frame-ancestors 'none'` (paired with `X-Frame-Options: DENY`)
- `form-action 'self'` (SSLCOMMERZ uses full-page navigation `window.location.assign(gatewayUrl)`, never cross-origin form POST)
- `script-src 'self' 'unsafe-inline'` (`'unsafe-eval'` is included ONLY in `development` for HMR, never in production)
- `style-src 'self' 'unsafe-inline'` (required for Tailwind/Sonner/Base-UI runtime styles)
- `img-src 'self' data: blob:` + HTTPS hosts from `NEXT_PUBLIC_IMAGE_HOSTS` (default `res.cloudinary.com`; local `http://localhost:5000` only in dev/local)
- `font-src 'self' data:` (all Google fonts are self-hosted by `next/font/google`)
- `connect-src 'self'` + `NEXT_PUBLIC_SOCKET_URL` (both `https:` and `wss:`) when configured
- `upgrade-insecure-requests` (production non-local HTTPS only)

### Testing & Rollout (`CSP_REPORT_ONLY`)
- Set `CSP_REPORT_ONLY=1` to emit `Content-Security-Policy-Report-Only` when onboarding a new CDN or origin.
- Default (`CSP_REPORT_ONLY=0` or unset) emits enforcing `Content-Security-Policy`.
- To add a new image host, append its hostname to `NEXT_PUBLIC_IMAGE_HOSTS=res.cloudinary.com,cdn.example.com` (no code changes needed).

## 2. Additional Security Headers
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (production non-local only)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Cross-Origin-Opener-Policy: same-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
- `poweredByHeader: false`
- Private/transactional routes (`/account/*`, `/cart`, `/wishlist`, `/checkout/*`, `/payment/*`, `/track-order`, auth routes): `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`.

## 3. Auth, Cookies & BFF Proxy Guarantees
- **Access tokens** live strictly in JavaScript memory (`src/lib/api/token-store.ts`), never in `localStorage`, `sessionStorage`, or URL query params.
- **Refresh cookie (`diano_refresh_token`):** `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/api/auth`.
- **Guest cookies (`diano_cart_token`, `diano_checkout_secret`):** `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/api/proxy`.
- **Presence cookie (`diano_has_session`):** Non-sensitive UX hint (`1`) for `src/proxy.ts` redirect only; never trusted for authorization.
- **BFF `/api/proxy/[...path]`:** Strict prefix allowlist (`admin/*`, `internal/*`, `users/*`, traversal `..` return `404`), same-origin check on mutating methods (`403`), 1 MB body cap (`413`), never forwards `Origin` to upstream, strips client-spoofed `guestSecretToken` / `guestToken` and injects server-side from HttpOnly cookies.
- **CMS HTML Sanitization:** All CMS `richText` blocks pass through `isomorphic-dompurify` (`sanitizeHtml`) and all links/images pass through `safeHref`/`safeImageSrc`.
- **Payment Truth:** `/payment/result` ignores `?status=` query params and reads exclusively from `GET /api/proxy/payments/:orderId/status`.
