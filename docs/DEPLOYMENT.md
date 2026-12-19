# Deployment Guide (`diano-client`)

## 1. Required Environment Variables

| Variable | Example (Production) | Notes |
| :--- | :--- | :--- |
| `API_BASE_URL` | `https://api.diano.com.bd` | Server-only direct URL to `diano-server`. |
| `NEXT_PUBLIC_SITE_URL` | `https://diano.com.bd` | Canonical HTTPS URL for `metadataBase`, `sitemap.xml`, `robots.txt`, and CSP. |
| `NEXT_PUBLIC_APP_NAME` | `DIANO` | Storefront display name fallback. |
| `NEXT_PUBLIC_SOCKET_URL` | `https://api.diano.com.bd` | Origin for lazy Socket.IO realtime; automatically allowlisted in CSP `connect-src` (`https:` + `wss:`). |
| `NEXT_PUBLIC_IMAGE_HOSTS` | `res.cloudinary.com` | Comma-separated HTTPS CDN hostnames for `next/image` and CSP `img-src`. |
| `CSP_REPORT_ONLY` | `0` | Set `1` during initial rollout if verifying new third-party hosts, then set `0` to enforce. |

## 2. Build & Start
```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

## 3. Option A: Vercel Deployment (Recommended)
1. Import the `diano-client` repository in Vercel (Framework Preset: **Next.js**).
2. Configure the environment variables above in Vercel Project Settings (Production & Preview).
3. Ensure `diano-server` `FRONTEND_URL` / CORS allowlist includes the Vercel domain (for Socket.IO & SSLCOMMERZ redirects to `/payment/result`).
4. Deploy. Verify `/robots.txt`, `/sitemap.xml`, `/api/proxy/public/site-config`, and response CSP headers.

## 4. Option B: VPS + Nginx Reverse Proxy
Run `next start -p 3000` under `systemd` or `pm2`, fronted by Nginx with TLS:
```nginx
server {
  listen 443 ssl http2;
  server_name diano.com.bd;

  # Next.js storefront + BFF
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```
If proxying Socket.IO on the API domain (`api.diano.com.bd`), ensure `/socket.io/` passes `Upgrade` and `Connection "upgrade"` headers with `proxy_read_timeout 60s`.

## 5. Health Checks & Rollback
- **Liveness:** `GET /` (200) and `GET /api/proxy/health` (verifies connectivity to `diano-server`).
- **Rollback:** On Vercel, promote the previous production deployment in 1 click. On VPS, keep the previous release directory/tag and restart `pm2`/`systemd`.
