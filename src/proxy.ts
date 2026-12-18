import { NextResponse, type NextRequest } from 'next/server';

const SESSION_HINT_COOKIE = 'diano_has_session';

/**
 * Next.js 16 `proxy.ts` (replaces `middleware.ts`):
 * Light UX guard for `/account` routes — redirects to `/login?returnTo=` when
 * the presence-only `diano_has_session` cookie (set alongside the Path=/api/auth
 * HttpOnly refresh cookie) is absent. Never trusts the cookie as proof of
 * identity; real authorization still comes from `diano-server` on every API call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSessionHint = request.cookies.get(SESSION_HINT_COOKIE)?.value === '1';

  if (!hasSessionHint) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = '';
    loginUrl.searchParams.set('returnTo', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/account', '/account/:path*'],
};
