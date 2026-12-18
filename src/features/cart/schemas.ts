import { z } from 'zod';
import { isSafeUrl } from '@/lib/security/url';
import type {
  CartDto,
  CartMergeResultDto,
  CartValidationResultDto,
} from './types';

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

const moneyStringSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v));

export const cartItemSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  productId: z.string().optional().default(''),
  name: z.string().optional().default('Product Item'),
  sku: z.string().optional().default(''),
  quantity: z.number().int().min(0),
  price: moneyStringSchema,
  lineTotal: moneyStringSchema,
  compareAtPrice: moneyStringSchema.nullable().optional().default(null),
  inventoryType: z.string().optional().default('READY_STOCK'),
  thumbnailUrl: z.string().nullable().optional().default(null),
});

export const cartTotalsSchema = z.object({
  subtotal: moneyStringSchema,
  totalItems: z.number().int().min(0),
  distinctItems: z.number().int().min(0),
});

export const cartPayloadSchema = z.object({
  id: z.string(),
  userId: z.string().nullable().optional().default(null),
  isGuest: z.boolean().optional().default(true),
  items: z.array(cartItemSchema).default([]),
  totals: cartTotalsSchema,
});

export const cartEnvelopeSchema = z.object({
  cart: cartPayloadSchema,
});

export const cartValidationIssueSchema = z.object({
  variantId: z.string(),
  productId: z.string().optional(),
  issue: z.enum(['PRICE_CHANGED', 'OUT_OF_STOCK', 'INSUFFICIENT_STOCK', 'UNAVAILABLE']),
  message: z.string(),
  oldPrice: moneyStringSchema.optional(),
  newPrice: moneyStringSchema.optional(),
  availableQuantity: z.number().int().min(0).optional(),
  requestedQuantity: z.number().int().min(0).optional(),
});

export const cartValidationResultSchema = z.object({
  isValid: z.boolean(),
  issues: z.array(cartValidationIssueSchema).default([]),
  updatedTotals: cartTotalsSchema,
});

export const cartMergeResultSchema = z.object({
  mergedCartId: z.string(),
  itemsCount: z.number().int().min(0),
  clampedItems: z
    .array(
      z.object({
        variantId: z.string(),
        requestedQuantity: z.number().int().min(0),
        mergedQuantity: z.number().int().min(0),
        reason: z.enum(['CLAMPED_TO_STOCK', 'CLAMPED_TO_LIMIT']),
      })
    )
    .default([]),
});

export const EMPTY_CART: CartDto = {
  id: '',
  userId: null,
  isGuest: true,
  items: [],
  totals: {
    subtotal: '0.00',
    totalItems: 0,
    distinctItems: 0,
  },
};

export function parseCartResponse(rawData: unknown): CartDto {
  // Backend wraps cart inside `data.cart`; also handle direct cart object defensively
  const wrapped = cartEnvelopeSchema.safeParse(rawData);
  const direct = wrapped.success ? null : cartPayloadSchema.safeParse(rawData);
  const parsed = wrapped.success ? wrapped.data.cart : direct?.success ? direct.data : null;

  if (!parsed) return EMPTY_CART;

  return {
    id: parsed.id,
    userId: parsed.userId,
    isGuest: parsed.isGuest,
    items: parsed.items.map((item) => ({
      ...item,
      thumbnailUrl: normalizeClientMediaUrl(item.thumbnailUrl),
    })),
    totals: parsed.totals,
  };
}

export function parseCartValidationResponse(rawData: unknown): CartValidationResultDto {
  const parsed = cartValidationResultSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      isValid: true,
      issues: [],
      updatedTotals: EMPTY_CART.totals,
    };
  }
  return parsed.data;
}

export function parseCartMergeResponse(rawData: unknown): CartMergeResultDto | null {
  const parsed = cartMergeResultSchema.safeParse(rawData);
  return parsed.success ? parsed.data : null;
}
