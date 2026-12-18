import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';

export const REFRESH_COOKIE_NAME = 'diano_refresh_token';
export const CART_COOKIE_NAME = 'diano_cart_token';
export const CHECKOUT_SECRET_COOKIE_NAME = 'diano_checkout_secret';

export const MAX_BFF_BODY_BYTES = 1_048_576; // 1 MB

/**
 * Verifies same-origin / non-cross-site browser requests on state-changing HTTP methods.
 */
export function isAllowedMutatingOrigin(req: NextRequest): boolean {
  const secFetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site' && secFetchSite !== 'none') {
    return false;
  }

  const origin = req.headers.get('origin');
  if (!origin) {
    // Allow non-browser / server-to-server callers when Sec-Fetch-Site wasn't cross-site
    return true;
  }

  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const proto = req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(/:$/, '');
  const expectedOrigin = host ? `${proto}://${host}` : req.nextUrl.origin;

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const allowedOrigins = new Set<string>([expectedOrigin, req.nextUrl.origin]);
  if (configuredSiteUrl) {
    try {
      allowedOrigins.add(new URL(configuredSiteUrl).origin);
    } catch {
      // ignore invalid URL
    }
  }

  return allowedOrigins.has(origin);
}

/**
 * Parses a single Set-Cookie header string and re-applies it onto a NextResponse
 * with narrowed Path, HttpOnly, SameSite=Lax, and Secure in production.
 */
export function relayCookieToResponse(
  res: NextResponse,
  setCookieHeader: string,
  allowedNames: ReadonlySet<string>,
  targetPath: string
): void {
  const parts = setCookieHeader.split(';').map((p) => p.trim());
  const first = parts[0];
  if (!first) return;
  const eqIdx = first.indexOf('=');
  if (eqIdx <= 0) return;

  const name = first.slice(0, eqIdx).trim();
  if (!allowedNames.has(name)) return;

  const value = first.slice(eqIdx + 1).trim();
  let maxAge: number | undefined;
  let expires: Date | undefined;

  for (const attr of parts.slice(1)) {
    const [rawKey, ...rest] = attr.split('=');
    const key = rawKey?.trim().toLowerCase();
    const val = rest.join('=').trim();
    if (key === 'max-age') {
      const parsed = Number.parseInt(val, 10);
      if (Number.isFinite(parsed)) maxAge = parsed;
    } else if (key === 'expires') {
      const d = new Date(val);
      if (!Number.isNaN(d.getTime())) expires = d;
    }
  }

  const isProd = process.env.NODE_ENV === 'production';
  res.cookies.set(name, value, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: targetPath,
    ...(maxAge !== undefined ? { maxAge } : {}),
    ...(expires !== undefined ? { expires } : {}),
  });
}

/**
 * Extracts all Set-Cookie headers safely from a Node fetch Response.
 */
export function getUpstreamSetCookies(upstream: Response): string[] {
  if (typeof upstream.headers.getSetCookie === 'function') {
    return upstream.headers.getSetCookie();
  }
  const single = upstream.headers.get('set-cookie');
  return single ? [single] : [];
}

/**
 * Checks for CRLF injection characters in header values.
 */
export function hasCrlf(value: string): boolean {
  return /[\r\n]/.test(value);
}
