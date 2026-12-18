export interface CartItemDto {
  id: string;
  variantId: string;
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  /** Server-provided unit price (Decimal string). Never do client math. */
  price: string;
  /** Server-provided line total (Decimal string). Never do client math. */
  lineTotal: string;
  compareAtPrice: string | null;
  inventoryType: string;
  thumbnailUrl: string | null;
}

export interface CartTotalsDto {
  /** Server-provided subtotal (Decimal string). Never compute on client. */
  subtotal: string;
  totalItems: number;
  distinctItems: number;
}

export interface CartDto {
  id: string;
  userId: string | null;
  isGuest: boolean;
  items: CartItemDto[];
  totals: CartTotalsDto;
}

export type CartValidationIssueType =
  | 'PRICE_CHANGED'
  | 'OUT_OF_STOCK'
  | 'INSUFFICIENT_STOCK'
  | 'UNAVAILABLE';

export interface CartValidationIssueDto {
  variantId: string;
  productId?: string;
  issue: CartValidationIssueType;
  message: string;
  oldPrice?: string;
  newPrice?: string;
  availableQuantity?: number;
  requestedQuantity?: number;
}

export interface CartValidationResultDto {
  isValid: boolean;
  issues: CartValidationIssueDto[];
  updatedTotals: CartTotalsDto;
}

export interface CartMergeClampedItemDto {
  variantId: string;
  requestedQuantity: number;
  mergedQuantity: number;
  reason: 'CLAMPED_TO_STOCK' | 'CLAMPED_TO_LIMIT';
}

export interface CartMergeResultDto {
  mergedCartId: string;
  itemsCount: number;
  clampedItems: CartMergeClampedItemDto[];
}
