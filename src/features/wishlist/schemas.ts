import { isSafeUrl } from '@/lib/security/url';
import type { WishlistDto, WishlistItemDto } from './types';

function normalizeClientMediaUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/')) {
    if (process.env.NODE_ENV !== 'production') {
      return `http://localhost:5000${trimmed}`;
    }
    return null;
  }
  return isSafeUrl(trimmed) ? trimmed : null;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asNullableMoney(v: unknown): string | null {
  if (typeof v === 'string' && v.trim().length > 0) return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function parseWishlistItem(raw: unknown): WishlistItemDto | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const id = asString(rec.id);
  const productId = asString(rec.productId);
  if (!id || !productId) return null;

  return {
    id,
    productId,
    variantId: typeof rec.variantId === 'string' ? rec.variantId : null,
    productName: asString(rec.productName, 'Product'),
    variantName: typeof rec.variantName === 'string' ? rec.variantName : null,
    sku: typeof rec.sku === 'string' ? rec.sku : null,
    price: asNullableMoney(rec.price),
    compareAtPrice: asNullableMoney(rec.compareAtPrice),
    thumbnailUrl: normalizeClientMediaUrl(rec.thumbnailUrl),
    inventoryType: asString(rec.inventoryType, 'READY_STOCK'),
    isAvailable: typeof rec.isAvailable === 'boolean' ? rec.isAvailable : true,
    createdAt: asString(rec.createdAt),
  };
}

export const EMPTY_WISHLIST: WishlistDto = {
  id: '',
  userId: '',
  totalItems: 0,
  items: [],
};

/**
 * Zero-dependency strict runtime boundary parser for `/wishlist/*` responses.
 * Handles both standard `{ wishlist: ... }` and move-to-cart `{ wishlist: { wishlist: ... } }`.
 */
export function parseWishlistResponse(rawData: unknown): WishlistDto {
  const rec = asRecord(rawData);
  if (!rec) return EMPTY_WISHLIST;

  let candidate: Record<string, unknown> = rec;
  const outer = asRecord(rec.wishlist);
  if (outer) {
    candidate = asRecord(outer.wishlist) ?? outer;
  }

  const id = asString(candidate.id);
  const userId = asString(candidate.userId);
  if (!id || !userId) return EMPTY_WISHLIST;

  const rawItems = Array.isArray(candidate.items) ? candidate.items : [];
  const items = rawItems
    .map(parseWishlistItem)
    .filter((item): item is WishlistItemDto => item !== null);

  const totalItems =
    typeof candidate.totalItems === 'number' &&
    Number.isInteger(candidate.totalItems) &&
    candidate.totalItems >= 0
      ? candidate.totalItems
      : items.length;

  return { id, userId, totalItems, items };
}
