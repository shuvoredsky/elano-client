import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const isLocalSite = siteUrl.startsWith('http://localhost') || siteUrl.startsWith('http://127.0.0.1');

// Env-driven image hosts (Decision 3: never hardcoded-only)
const configuredImageHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS || 'res.cloudinary.com')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

const remotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = configuredImageHosts.map(
  (hostname) => ({
    protocol: 'https',
    hostname,
    pathname: '/**',
  })
);

if (!isProd || isLocalSite) {
  remotePatterns.push(
    {
      protocol: 'http',
      hostname: 'localhost',
      port: '5000',
      pathname: '/uploads/**',
    },
    {
      protocol: 'http',
      hostname: '127.0.0.1',
      port: '5000',
      pathname: '/uploads/**',
    }
  );
}

function buildCspHeader(): string {
  const imgSources = ["'self'", 'data:', 'blob:', ...configuredImageHosts.map((h) => `https://${h}`)];
  if (!isProd || isLocalSite) {
    imgSources.push('http://localhost:5000', 'http://127.0.0.1:5000');
  }

  const connectSources = ["'self'"];
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL?.trim();
  if (socketUrl) {
    try {
      const parsed = new URL(socketUrl);
      connectSources.push(parsed.origin);
      const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      connectSources.push(`${wsProto}//${parsed.host}`);
    } catch {
      // Ignore malformed socket URL
    }
  } else if (!isProd) {
    connectSources.push('http://localhost:5000', 'ws://localhost:5000');
  }

  const scriptSources = ["'self'", "'unsafe-inline'"];
  if (!isProd) {
    scriptSources.push("'unsafe-eval'");
  }

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src ${scriptSources.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSources.join(' ')}`,
    "font-src 'self' data:",
    `connect-src ${connectSources.join(' ')}`,
  ];

  if (isProd && !isLocalSite) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    dangerouslyAllowLocalIP: !isProd || isLocalSite,
    remotePatterns,
  },
  async headers() {
    const cspHeaderKey =
      process.env.CSP_REPORT_ONLY === '1'
        ? 'Content-Security-Policy-Report-Only'
        : 'Content-Security-Policy';

    const baseSecurityHeaders = [
      { key: cspHeaderKey, value: buildCspHeader() },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=()',
      },
      ...(isProd && !isLocalSite
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
        : []),
    ];

    const privateHeaders = [
      { key: 'Cache-Control', value: 'private, no-store' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ];

    const privateRoutes = [
      '/cart',
      '/wishlist',
      '/checkout',
      '/checkout/:path*',
      '/account',
      '/account/:path*',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password',
      '/verify-email',
      '/payment/:path*',
      '/order/:path*',
      '/track-order',
      '/dev/:path*',
    ];

    return [
      {
        source: '/(.*)',
        headers: baseSecurityHeaders,
      },
      ...privateRoutes.map((source) => ({
        source,
        headers: privateHeaders,
      })),
    ];
  },
};

export default nextConfig;
