import { ApiError } from '@/lib/api/api-error-class';
import { mapApiErrorToUserMessage } from '@/lib/errors';

export type CheckoutErrorKind =
  | 'SESSION_EXPIRED'
  | 'OUT_OF_STOCK'
  | 'PRICE_CHANGED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'COUPON_ERROR'
  | 'AUTH_EXPIRED'
  | 'GENERIC';

export interface ClassifiedCheckoutError {
  kind: CheckoutErrorKind;
  message: string;
}

export function classifyCheckoutError(error: unknown): ClassifiedCheckoutError {
  if (error instanceof ApiError) {
    const msg = error.message || '';

    if (error.status === 401) {
      return {
        kind: 'AUTH_EXPIRED',
        message: 'Your session has expired. Please sign in again to continue.',
      };
    }

    if (/session.*expir|expired.*session|checkout session not found/i.test(msg)) {
      return {
        kind: 'SESSION_EXPIRED',
        message: 'Your checkout session has expired. We will refresh your checkout with current prices.',
      };
    }

    if (/idempotency/i.test(msg) || (error.status === 409 && /already.*processed|duplicate/i.test(msg))) {
      return {
        kind: 'IDEMPOTENCY_CONFLICT',
        message: 'This order request was already submitted or modified. Please review your bag and try again.',
      };
    }

    if (/out of stock|insufficient stock|stock/i.test(msg)) {
      return {
        kind: 'OUT_OF_STOCK',
        message: msg || 'One or more items in your bag are out of stock. Please review your cart.',
      };
    }

    if (/price.*changed|price.*updated/i.test(msg)) {
      return {
        kind: 'PRICE_CHANGED',
        message: 'An item price changed while you were checking out. Please review the updated summary.',
      };
    }

    if (/coupon|promo|minimum.*spend|min.*order|usage limit|expired/i.test(msg)) {
      return {
        kind: 'COUPON_ERROR',
        message: msg || 'This coupon code cannot be applied to your order.',
      };
    }
  }

  return {
    kind: 'GENERIC',
    message: mapApiErrorToUserMessage(error),
  };
}
