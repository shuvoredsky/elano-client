const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;

export interface SafeUrlOptions {
  /** Allow safe raster base64 data:image/* URIs (never SVG). Default: false. */
  allowDataImage?: boolean;
}

/**
 * Validates that a URL is safe for navigation or image rendering (zero external dependencies).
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

  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;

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

export function safeHref(rawUrl: string | null | undefined, fallback = '#'): string {
  return isSafeUrl(rawUrl) ? rawUrl!.trim() : fallback;
}

export function safeImageSrc(rawUrl: string | null | undefined, fallback = ''): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.toLowerCase().startsWith('mailto:') || trimmed.toLowerCase().startsWith('tel:')) {
    return fallback;
  }
  return isSafeUrl(trimmed, { allowDataImage: true }) ? trimmed : fallback;
}
