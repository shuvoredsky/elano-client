import { z } from 'zod';
import { isSafeUrl } from '@/lib/security/url';
import type { WishlistDto } from './types';

function normalizeClientMediaUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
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

const nullableMoneySchema = z
  .union([z.string(), z.number()])
  .nullable()
  .optional()
  .transform((v) => (v === null || v === undefined ? null : String(v)));

export const wishlistItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  variantId: z.string().nullable().optional().default(null),
  productName: z.string().optional().default('Product'),
  variantName: z.string().nullable().optional().default(null),
  sku: z.string().nullable().optional().default(null),
  price: nullableMoneySchema,
  compareAtPrice: nullableMoneySchema,
  thumbnailUrl: z.string().nullable().optional().default(null),
  inventoryType: z.string().optional().default('READY_STOCK'),
  isAvailable: z.boolean().optional().default(true),
  createdAt: z.string().optional().default(''),
});

export const wishlistPayloadSchema = z.object({
  id: z.string(),
  userId: z.string(),
  totalItems: z.number().int().min(0),
  items: z.array(wishlistItemSchema).default([]),
});

export const EMPTY_WISHLIST: WishlistDto = {
  id: '',
  userId: '',
  totalItems: 0,
  items: [],
};

export function parseWishlistResponse(rawData: unknown): WishlistDto {
  if (!rawData || typeof rawData !== 'object') return EMPTY_WISHLIST;

  const rec = rawData as Record<string, unknown>;
  // Handle:
  // 1) GET/POST/DELETE: { wishlist: { id, userId, totalItems, items } }
  // 2) POST move-to-cart: { wishlist: { wishlist: { id, userId, totalItems, items } }, cartItemAdded: true }
  // 3) Direct: { id, userId, totalItems, items }
  let candidate: unknown = rec;
  if (rec.wishlist && typeof rec.wishlist === 'object') {
    const inner = rec.wishlist as Record<string, unknown>;
    candidate = inner.wishlist && typeof inner.wishlist === 'object' ? inner.wishlist : inner;
  }

  const parsed = wishlistPayloadSchema.safeParse(candidate);
  if (!parsed.success) return EMPTY_WISHLIST;

  return {
    id: parsed.data.id,
    userId: parsed.data.userId,
    totalItems: parsed.data.totalItems,
    items: parsed.data.items.map((item) => ({
      ...item,
      thumbnailUrl: normalizeClientMediaUrl(item.thumbnailUrl),
    })),
  };
}
