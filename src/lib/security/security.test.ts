import { describe, expect, it } from 'vitest';
import { isSafeUrl, safeHref, safeImageSrc, sanitizeHtml } from './index';
import { bdPhoneSchema, optionalBdPhoneSchema } from '../validation/phone';

describe('src/lib/security & BD phone validation', () => {
  it('strips XSS scripts, event handlers, and dangerous URLs from HTML', () => {
    const dirty =
      '<p>Hello <strong>DIANO</strong></p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">click</a>';
    const clean = sanitizeHtml(dirty);
    expect(clean).toContain('<p>Hello <strong>DIANO</strong></p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
  });

  it('blocks javascript:, vbscript:, data:text/html, and protocol-relative URLs', () => {
    expect(isSafeUrl('https://res.cloudinary.com/diano/img.webp')).toBe(true);
    expect(isSafeUrl('/products/linen-blazer')).toBe(true);
    expect(isSafeUrl('mailto:support@diano.com')).toBe(true);
    expect(isSafeUrl('tel:+8801712345678')).toBe(true);

    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('JAVASCRIPT:alert(1)')).toBe(false);
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeUrl('//evil.example.com/phish')).toBe(false);
    expect(safeHref('javascript:void(0)', '/')).toBe('/');
  });

  it('validates safeImageSrc and rejects SVG/script data URLs', () => {
    expect(safeImageSrc('https://res.cloudinary.com/diano/a.jpg')).toBe(
      'https://res.cloudinary.com/diano/a.jpg'
    );
    expect(safeImageSrc('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );
    expect(safeImageSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe('');
    expect(safeImageSrc('mailto:a@b.com')).toBe('');
    expect(safeImageSrc('javascript:alert(1)')).toBe('');
  });

  it('validates Bangladesh phone numbers accurately', () => {
    expect(bdPhoneSchema.safeParse('01712345678').success).toBe(true);
    expect(bdPhoneSchema.safeParse('+8801812345678').success).toBe(true);
    expect(bdPhoneSchema.safeParse('01212345678').success).toBe(false); // 012 invalid operator
    expect(bdPhoneSchema.safeParse('0171234').success).toBe(false);
    expect(optionalBdPhoneSchema.safeParse('').success).toBe(true);
    expect(optionalBdPhoneSchema.safeParse('invalid').success).toBe(false);
  });
});
