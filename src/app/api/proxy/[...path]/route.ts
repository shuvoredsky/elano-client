import { NextResponse, type NextRequest } from 'next/server';
import { getServerConfig } from '@/lib/server-config';
import {
  CART_COOKIE_NAME,
  CHECKOUT_SECRET_COOKIE_NAME,
  getUpstreamSetCookies,
  hasCrlf,
  isAllowedMutatingOrigin,
  MAX_BFF_BODY_BYTES,
  relayCookieToResponse,
} from '@/lib/bff/helpers';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

const ALLOWED_PREFIXES = new Set([
  'public',
  'categories',
  'products',
  'flash-sales',
  'shipping',
  'cart',
  'wishlist',
  'checkout',
  'orders',
  'payments',
  'customers',
  'notifications',
  'reasons',
  'health',
  'ready',
]);

const BLOCKED_PREFIXES = new Set([
  'admin',
  'internal',
  'users',
  'roles',
  'permissions',
  'inventory',
  'suppliers',
  'purchase-orders',
  'settings',
  'banners',
  'pages',
  'abandoned-checkouts',
]);

const FORWARDED_REQUEST_HEADERS = [
  'authorization',
  'accept',
  'accept-language',
  'content-type',
  'idempotency-key',
] as const;

const ALLOWED_PROXY_COOKIES = new Set([CART_COOKIE_NAME, CHECKOUT_SECRET_COOKIE_NAME]);

function isValidPathSegments(segments: string[]): boolean {
  if (!segments || segments.length === 0) return false;
  const first = segments[0]?.toLowerCase() ?? '';
  if (BLOCKED_PREFIXES.has(first) || !ALLOWED_PREFIXES.has(first)) {
    return false;
  }

  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') return false;
    let decoded: string;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      return false;
    }
    if (decoded.includes('..') || decoded.includes('/') || decoded.includes('\\') || decoded.includes('\0')) {
      return false;
    }
  }
  return true;
}

async function handleProxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const method = req.method.toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    return NextResponse.json(
      { success: false, message: 'Method not allowed' },
      { status: 405, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const { path: segments } = await context.params;
  if (!isValidPathSegments(segments)) {
    return NextResponse.json(
      { success: false, message: 'Endpoint not found' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  if (method !== 'GET' && !isAllowedMutatingOrigin(req)) {
    return NextResponse.json(
      { success: false, message: 'Cross-site request blocked' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const joinedPath = segments.map((s) => encodeURIComponent(s)).join('/');
  const query = req.nextUrl.search;
  const { API_BASE_URL } = getServerConfig();
  const upstreamUrl = `${API_BASE_URL}/api/v1/${joinedPath}${query}`;

  const forwardHeaders = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const val = req.headers.get(name);
    if (!val) continue;
    if (hasCrlf(val)) {
      return NextResponse.json(
        { success: false, message: `Invalid header: ${name}` },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
    forwardHeaders.set(name, val);
  }

  const userAgent = req.headers.get('user-agent');
  if (userAgent && !hasCrlf(userAgent)) {
    forwardHeaders.set('User-Agent', userAgent);
  }

  // Forward ONLY guest cart & checkout cookies (never diano_refresh_token)
  const cartCookie = req.cookies.get(CART_COOKIE_NAME)?.value;
  const checkoutSecret = req.cookies.get(CHECKOUT_SECRET_COOKIE_NAME)?.value;
  const cookiePairs: string[] = [];
  if (cartCookie) cookiePairs.push(`${CART_COOKIE_NAME}=${cartCookie}`);
  if (checkoutSecret) cookiePairs.push(`${CHECKOUT_SECRET_COOKIE_NAME}=${checkoutSecret}`);
  if (cookiePairs.length > 0) {
    forwardHeaders.set('Cookie', cookiePairs.join('; '));
  }

  // Server-side x-guest-token injection strictly for /payments/*
  const isPaymentsRoute = segments[0] === 'payments';
  if (isPaymentsRoute) {
    const guestToken = checkoutSecret || cartCookie;
    if (guestToken && !hasCrlf(guestToken)) {
      forwardHeaders.set('x-guest-token', guestToken);
    }
  }

  // Prepare request body (with 1 MB limit & server-side token injection on POST /orders, /cart/merge, /payments/initiate)
  let body: BodyInit | undefined;
  const isOrdersPost = method === 'POST' && segments.length === 1 && segments[0] === 'orders';
  const isCartMergePost =
    method === 'POST' && segments.length === 2 && segments[0] === 'cart' && segments[1] === 'merge';
  const isPaymentInitiatePost =
    method === 'POST' && segments.length === 2 && segments[0] === 'payments' && segments[1] === 'initiate';

  if (isCartMergePost) {
    if (!cartCookie) {
      return NextResponse.json(
        { success: true, data: null },
        { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
    body = JSON.stringify({ guestToken: cartCookie });
    forwardHeaders.set('Content-Type', 'application/json');
  } else if (method !== 'GET') {
    const contentType = req.headers.get('content-type') ?? '';
    const buf = await req.arrayBuffer();
    if (buf.byteLength > MAX_BFF_BODY_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    if (isOrdersPost && contentType.includes('application/json') && buf.byteLength > 0) {
      try {
        const parsed = JSON.parse(Buffer.from(buf).toString('utf8')) as Record<string, unknown>;
        // Strip any client-spoofed guestSecretToken and inject strictly from HttpOnly cookie
        delete parsed.guestSecretToken;
        if (checkoutSecret) {
          parsed.guestSecretToken = checkoutSecret;
        }
        body = JSON.stringify(parsed);
        forwardHeaders.set('Content-Type', 'application/json');
      } catch {
        return NextResponse.json(
          { success: false, message: 'Invalid JSON request body' },
          { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
        );
      }
    } else if (isPaymentInitiatePost && contentType.includes('application/json') && buf.byteLength > 0) {
      try {
        const parsed = JSON.parse(Buffer.from(buf).toString('utf8')) as Record<string, unknown>;
        // Strip any client-spoofed guestToken and inject strictly from HttpOnly cookie
        delete parsed.guestToken;
        const guestToken = checkoutSecret || cartCookie;
        if (guestToken) {
          parsed.guestToken = guestToken;
        }
        body = JSON.stringify(parsed);
        forwardHeaders.set('Content-Type', 'application/json');
      } catch {
        return NextResponse.json(
          { success: false, message: 'Invalid JSON request body' },
          { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
        );
      }
    } else if (buf.byteLength > 0) {
      body = buf;
    }
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method,
      headers: forwardHeaders,
      ...(body !== undefined ? { body } : {}),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get('content-type');
    if (contentType) responseHeaders.set('Content-Type', contentType);
    const contentDisposition = upstream.headers.get('content-disposition');
    if (contentDisposition) responseHeaders.set('Content-Disposition', contentDisposition);
    const retryAfter = upstream.headers.get('retry-after');
    if (retryAfter) responseHeaders.set('Retry-After', retryAfter);
    const rateLimitReset = upstream.headers.get('ratelimit-reset');
    if (rateLimitReset) responseHeaders.set('RateLimit-Reset', rateLimitReset);
    responseHeaders.set('Cache-Control', 'private, no-store');

    const res = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });

    // Relay ONLY guest cart & checkout cookies onto our origin; never expose raw x-cart-token/x-checkout-secret headers
    for (const sc of getUpstreamSetCookies(upstream)) {
      relayCookieToResponse(res, sc, ALLOWED_PROXY_COOKIES, '/api/proxy');
    }

    return res;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Upstream API is temporarily unavailable' },
      { status: 502, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}

export const GET = handleProxyRequest;
export const POST = handleProxyRequest;
export const PUT = handleProxyRequest;
export const PATCH = handleProxyRequest;
export const DELETE = handleProxyRequest;
