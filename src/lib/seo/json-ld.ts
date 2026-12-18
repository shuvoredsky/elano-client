/**
 * Serializes JSON-LD safely for embedding inside `<script type="application/ld+json">`.
 * Escapes `<`, `&`, U+2028, and U+2029 to prevent script breakout XSS.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
