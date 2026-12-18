const AUTH_LOOP_PREFIXES = ['/login', '/register', '/forgot-password', '/reset-password'];

/**
 * Validates a `returnTo` redirect parameter to prevent open-redirect attacks.
 * Allows ONLY same-origin relative paths starting with a single `/`.
 */
export function safeReturnTo(raw: string | null | undefined, fallback = '/'): string {
  if (!raw || typeof raw !== 'string') return fallback;

  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return fallback;

  // Block protocol-relative (`//`), backslashes (`/\`), control chars, and whitespace
  if (
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }

  // Decode once to catch encoded bypasses like `/%2f/evil.com`, `/%5cevil.com`, or `javascript:`
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return fallback;
  }

  if (
    !decoded.startsWith('/') ||
    decoded.startsWith('//') ||
    decoded.includes('\\') ||
    /^[a-z][a-z0-9+.-]*:/i.test(decoded.slice(1)) ||
    /[\u0000-\u001F\u007F]/.test(decoded)
  ) {
    return fallback;
  }

  // Confirm URL parser keeps it on the dummy same-origin host
  try {
    const parsed = new URL(trimmed, 'https://diano.local');
    if (parsed.origin !== 'https://diano.local') return fallback;
    if (AUTH_LOOP_PREFIXES.some((prefix) => parsed.pathname === prefix || parsed.pathname.startsWith(`${prefix}/`))) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
