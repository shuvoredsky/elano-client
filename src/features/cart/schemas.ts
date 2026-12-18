import { isSafeUrl } from '@/lib/security/url';
import type {
  CartDto,
  CartItemDto,
  CartMergeClampedItemDto,
  CartMergeResultDto,
  CartTotalsDto,
  CartValidationIssueDto,
  CartValidationIssueType,
  CartValidationResultDto,
} from './types';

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

function asMoneyString(v: unknown): string | null {
  if (typeof v === 'string' && v.trim().length > 0) return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function asNonNegInt(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : fallback;
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function parseTotals(raw: unknown): CartTotalsDto | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const subtotal = asMoneyString(rec.subtotal);
  if (!subtotal) return null;
  return {
    subtotal,
    totalItems: asNonNegInt(rec.totalItems, 0),
    distinctItems: asNonNegInt(rec.distinctItems, 0),
  };
}

function parseCartItem(raw: unknown): CartItemDto | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const id = asString(rec.id);
  const variantId = asString(rec.variantId);
  const price = asMoneyString(rec.price);
  const lineTotal = asMoneyString(rec.lineTotal);
  if (!id || !variantId || !price || !lineTotal) return null;

  return {
    id,
    variantId,
    productId: asString(rec.productId),
    name: asString(rec.name, 'Product Item'),
    sku: asString(rec.sku),
    quantity: asNonNegInt(rec.quantity, 0),
    price,
    lineTotal,
    compareAtPrice: asMoneyString(rec.compareAtPrice),
    inventoryType: asString(rec.inventoryType, 'READY_STOCK'),
    thumbnailUrl: normalizeClientMediaUrl(rec.thumbnailUrl),
  };
}

const VALID_ISSUE_TYPES = new Set<CartValidationIssueType>([
  'PRICE_CHANGED',
  'OUT_OF_STOCK',
  'INSUFFICIENT_STOCK',
  'UNAVAILABLE',
]);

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

/**
 * Zero-dependency strict runtime boundary parser for `/cart` responses.
 * Keeps `zod` out of the shared storefront header bundle while enforcing full runtime type safety.
 */
export function parseCartResponse(rawData: unknown): CartDto {
  const rec = asRecord(rawData);
  if (!rec) return EMPTY_CART;

  const candidate = asRecord(rec.cart) ?? rec;
  const id = asString(candidate.id);
  const totals = parseTotals(candidate.totals);
  if (!id || !totals) return EMPTY_CART;

  const rawItems = Array.isArray(candidate.items) ? candidate.items : [];
  const items = rawItems
    .map(parseCartItem)
    .filter((item): item is CartItemDto => item !== null);

  return {
    id,
    userId: typeof candidate.userId === 'string' ? candidate.userId : null,
    isGuest: typeof candidate.isGuest === 'boolean' ? candidate.isGuest : true,
    items,
    totals,
  };
}

export function parseCartValidationResponse(rawData: unknown): CartValidationResultDto {
  const rec = asRecord(rawData);
  if (!rec || typeof rec.isValid !== 'boolean') {
    return { isValid: true, issues: [], updatedTotals: EMPTY_CART.totals };
  }

  const updatedTotals = parseTotals(rec.updatedTotals) ?? EMPTY_CART.totals;
  const rawIssues = Array.isArray(rec.issues) ? rec.issues : [];
  const issues: CartValidationIssueDto[] = [];

  for (const entry of rawIssues) {
    const item = asRecord(entry);
    if (!item) continue;
    const variantId = asString(item.variantId);
    const issue = item.issue as CartValidationIssueType;
    const message = asString(item.message);
    if (!variantId || !VALID_ISSUE_TYPES.has(issue) || !message) continue;

    issues.push({
      variantId,
      ...(typeof item.productId === 'string' ? { productId: item.productId } : {}),
      issue,
      message,
      ...(asMoneyString(item.oldPrice) ? { oldPrice: asMoneyString(item.oldPrice)! } : {}),
      ...(asMoneyString(item.newPrice) ? { newPrice: asMoneyString(item.newPrice)! } : {}),
      ...(typeof item.availableQuantity === 'number' && Number.isInteger(item.availableQuantity)
        ? { availableQuantity: item.availableQuantity }
        : {}),
      ...(typeof item.requestedQuantity === 'number' && Number.isInteger(item.requestedQuantity)
        ? { requestedQuantity: item.requestedQuantity }
        : {}),
    });
  }

  return {
    isValid: rec.isValid,
    issues,
    updatedTotals,
  };
}

export function parseCartMergeResponse(rawData: unknown): CartMergeResultDto | null {
  const rec = asRecord(rawData);
  if (!rec) return null;
  const mergedCartId = asString(rec.mergedCartId);
  if (!mergedCartId) return null;

  const rawClamped = Array.isArray(rec.clampedItems) ? rec.clampedItems : [];
  const clampedItems: CartMergeClampedItemDto[] = [];

  for (const entry of rawClamped) {
    const item = asRecord(entry);
    if (!item) continue;
    const variantId = asString(item.variantId);
    const reason = item.reason;
    if (
      !variantId ||
      (reason !== 'CLAMPED_TO_STOCK' && reason !== 'CLAMPED_TO_LIMIT')
    ) {
      continue;
    }
    clampedItems.push({
      variantId,
      requestedQuantity: asNonNegInt(item.requestedQuantity, 0),
      mergedQuantity: asNonNegInt(item.mergedQuantity, 0),
      reason,
    });
  }

  return {
    mergedCartId,
    itemsCount: asNonNegInt(rec.itemsCount, 0),
    clampedItems,
  };
}
