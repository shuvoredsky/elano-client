import { ApiError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import {
  parseCartMergeResponse,
  parseCartResponse,
  parseCartValidationResponse,
} from './schemas';
import type {
  CartDto,
  CartMergeResultDto,
  CartValidationResultDto,
} from './types';

interface ApiEnvelope {
  success?: boolean;
  data?: unknown;
  message?: string;
  code?: string;
  errors?: unknown;
}

async function cartRequest<T>(
  path: string,
  init: RequestInit & { parse: (data: unknown) => T }
): Promise<T> {
  const { parse, headers, ...rest } = init;
  const token = getAccessToken();
  const mergedHeaders = new Headers(headers);
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`/api/proxy${path}`, {
      credentials: 'include',
      ...rest,
      headers: mergedHeaders,
    });
  } catch {
    throw new ApiError({
      status: 0,
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
  }

  const json = (await res.json().catch(() => null)) as ApiEnvelope | null;

  if (!res.ok) {
    throw new ApiError({
      status: res.status,
      message: json?.message || 'Request failed',
      code: json?.code,
      details: json?.errors ?? json,
    });
  }

  return parse(json?.data);
}

export function fetchCart(): Promise<CartDto> {
  return cartRequest('/cart', {
    method: 'GET',
    parse: parseCartResponse,
  });
}

export function addCartItem(input: {
  variantId: string;
  quantity: number;
}): Promise<CartDto> {
  return cartRequest('/cart/items', {
    method: 'POST',
    body: JSON.stringify(input),
    parse: parseCartResponse,
  });
}

export function updateCartItemQuantity(input: {
  variantId: string;
  quantity: number;
}): Promise<CartDto> {
  return cartRequest(`/cart/items/${encodeURIComponent(input.variantId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity: input.quantity }),
    parse: parseCartResponse,
  });
}

export function removeCartItem(variantId: string): Promise<CartDto> {
  return cartRequest(`/cart/items/${encodeURIComponent(variantId)}`, {
    method: 'DELETE',
    parse: parseCartResponse,
  });
}

export function clearCartRequest(): Promise<CartDto> {
  return cartRequest('/cart', {
    method: 'DELETE',
    parse: parseCartResponse,
  });
}

export function validateCartRequest(): Promise<CartValidationResultDto> {
  return cartRequest('/cart/validate', {
    method: 'POST',
    parse: parseCartValidationResponse,
  });
}

/**
 * Merges the guest cart (identified by HttpOnly `diano_cart_token` cookie via proxy)
 * into the authenticated customer's cart. Wired into login in Task 7.
 */
export function mergeGuestCart(): Promise<CartMergeResultDto | null> {
  return cartRequest('/cart/merge', {
    method: 'POST',
    parse: parseCartMergeResponse,
  });
}
