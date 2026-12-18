import DOMPurify from 'isomorphic-dompurify';

const ALLOWED_HTML_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'a',
  'span',
  'div',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'hr',
  'img',
];

const ALLOWED_HTML_ATTR = ['href', 'title', 'target', 'rel', 'src', 'alt', 'width', 'height'];

const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Sanitizes untrusted HTML (product descriptions, CMS rich text) with a strict allowlist.
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty) return '';
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ALLOWED_HTML_TAGS,
    ALLOWED_ATTR: ALLOWED_HTML_ATTR,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
    ALLOW_DATA_ATTR: false,
  });
}

export interface SafeUrlOptions {
  /** Allow safe raster base64 data:image/* URIs (never SVG). Default: false. */
  allowDataImage?: boolean;
}

/**
 * Validates that a URL is safe for navigation or image rendering.
 * Blocks `javascript:`, `vbscript:`, `data:` (except safe raster images when opted in),
 * and protocol-relative `//evil.com` URLs.
 */
export function isSafeUrl(
  rawUrl: string | null | undefined,
  options: SafeUrlOptions = {}
): boolean {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  // Reject control characters / whitespace obfuscation (e.g. "java\nscript:")
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  // Block protocol-relative URLs (//evil.com)
  if (trimmed.startsWith('//')) return false;

  // Allow safe internal relative paths & hash fragments
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;

  // Safe raster data:image/* only if explicitly allowed (never data:image/svg+xml)
  if (trimmed.toLowerCase().startsWith('data:')) {
    return Boolean(options.allowDataImage && SAFE_DATA_IMAGE_REGEX.test(trimmed));
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    return (
      protocol === 'https:' ||
      protocol === 'http:' ||
      protocol === 'mailto:' ||
      protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

/**
 * Returns a safe href or the provided fallback ("#").
 */
export function safeHref(rawUrl: string | null | undefined, fallback = '#'): string {
  return isSafeUrl(rawUrl) ? rawUrl!.trim() : fallback;
}

/**
 * Returns a safe image src (https, http, internal relative path, or safe raster data:image)
 * or the provided fallback ("").
 */
export function safeImageSrc(rawUrl: string | null | undefined, fallback = ''): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.toLowerCase().startsWith('mailto:') || trimmed.toLowerCase().startsWith('tel:')) {
    return fallback;
  }
  return isSafeUrl(trimmed, { allowDataImage: true }) ? trimmed : fallback;
}
