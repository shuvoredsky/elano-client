import { NextResponse, type NextRequest } from 'next/server';
import { getServerConfig } from '@/lib/server-config';
import {
  getUpstreamSetCookies,
  hasCrlf,
  isAllowedMutatingOrigin,
  MAX_BFF_BODY_BYTES,
  REFRESH_COOKIE_NAME,
  relayCookieToResponse,
} from '@/lib/bff/helpers';

const ALLOWED_POST_ACTIONS = new Set([
  'login',
  'register',
  'refresh',
  'logout',
  'logout-all',
  'forgot-password',
  'reset-password',
  'verify-email',
  'change-password',
]);

const ALLOWED_GET_ACTIONS = new Set(['me', 'login-history']);

const ALLOWED_AUTH_COOKIES = new Set([REFRESH_COOKIE_NAME]);
const SESSION_HINT_COOKIE = 'diano_has_session';

function stripRefreshTokenField(payload: unknown): unknown {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return payload;
  }
  const obj = { ...(payload as Record<string, unknown>) };
  delete obj.refreshToken;
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    const dataCopy = { ...(obj.data as Record<string, unknown>) };
    delete dataCopy.refreshToken;
    obj.data = dataCopy;
  }
  return obj;
}

async function handleAuthRequest(
  req: NextRequest,
  context: { params: Promise<{ action: string[] }> }
): Promise<NextResponse> {
  const { action: segments } = await context.params;
  if (!segments || segments.length !== 1) {
    return NextResponse.json(
      { success: false, message: 'Auth endpoint not found' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const action = segments[0] ?? '';
  const method = req.method.toUpperCase();

  if (method === 'POST' && !ALLOWED_POST_ACTIONS.has(action)) {
    return NextResponse.json(
      { success: false, message: 'Auth action not allowed' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
  if (method === 'GET' && !ALLOWED_GET_ACTIONS.has(action)) {
    return NextResponse.json(
      { success: false, message: 'Auth action not allowed' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
  if (method !== 'GET' && method !== 'POST') {
    return NextResponse.json(
      { success: false, message: 'Method not allowed' },
      { status: 405, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  if (method === 'POST' && !isAllowedMutatingOrigin(req)) {
    return NextResponse.json(
      { success: false, message: 'Cross-site request blocked' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const { API_BASE_URL } = getServerConfig();
  const upstreamUrl = `${API_BASE_URL}/api/v1/auth/${encodeURIComponent(action)}`;

  const forwardHeaders = new Headers();
  forwardHeaders.set('Accept', 'application/json');

  const authHeader = req.headers.get('authorization');
  if (authHeader) {
    if (hasCrlf(authHeader)) {
      return NextResponse.json(
        { success: false, message: 'Invalid authorization header' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
    forwardHeaders.set('Authorization', authHeader);
  }

  const userAgent = req.headers.get('user-agent');
  if (userAgent && !hasCrlf(userAgent)) {
    forwardHeaders.set('User-Agent', userAgent);
  }

  const origin = req.headers.get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL ?? req.nextUrl.origin;
  if (origin && !hasCrlf(origin)) {
    forwardHeaders.set('Origin', origin);
  }

  const refreshCookie = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (refreshCookie) {
    forwardHeaders.set('Cookie', `${REFRESH_COOKIE_NAME}=${refreshCookie}`);
  }

  let bodyText: string | undefined;
  if (method === 'POST') {
    const raw = await req.text();
    if (Buffer.byteLength(raw, 'utf8') > MAX_BFF_BODY_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
    if (raw.length > 0) {
      forwardHeaders.set('Content-Type', 'application/json');
      bodyText = raw;
    }
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method,
      headers: forwardHeaders,
      ...(bodyText !== undefined ? { body: bodyText } : {}),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });

    const contentType = upstream.headers.get('content-type') ?? '';
    let res: NextResponse;

    if (contentType.includes('application/json')) {
      const json: unknown = await upstream.json().catch(() => ({
        success: false,
        message: 'Invalid upstream JSON response',
      }));
      res = NextResponse.json(stripRefreshTokenField(json), {
        status: upstream.status,
      });
    } else {
      const text = await upstream.text();
      res = new NextResponse(text, {
        status: upstream.status,
        headers: { 'Content-Type': contentType || 'text/plain; charset=utf-8' },
      });
    }

    res.headers.set('Cache-Control', 'private, no-store');

    for (const sc of getUpstreamSetCookies(upstream)) {
      relayCookieToResponse(res, sc, ALLOWED_AUTH_COOKIES, '/api/auth');
    }

    const isProd = process.env.NODE_ENV === 'production';
    if (
      upstream.ok &&
      (action === 'login' || action === 'register' || action === 'refresh')
    ) {
      res.cookies.set(SESSION_HINT_COOKIE, '1', {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
    } else if (
      action === 'logout' ||
      action === 'logout-all' ||
      (action === 'change-password' && upstream.ok) ||
      (action === 'refresh' && !upstream.ok)
    ) {
      res.cookies.set(SESSION_HINT_COOKIE, '', {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
    }

    return res;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Authentication service is temporarily unavailable' },
      { status: 502, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
