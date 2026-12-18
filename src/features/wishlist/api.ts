import { ApiError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import { parseWishlistResponse } from './schemas';
import type { WishlistDto } from './types';

interface ApiEnvelope {
  success?: boolean;
  data?: unknown;
  message?: string;
  code?: string;
  errors?: unknown;
}

async function wishlistRequest(path: string, init: RequestInit): Promise<WishlistDto> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`/api/proxy${path}`, {
      credentials: 'include',
      ...init,
      headers,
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

  return parseWishlistResponse(json?.data);
}

export function fetchWishlist(): Promise<WishlistDto> {
  return wishlistRequest('/wishlist/items', { method: 'GET' });
}

export function addWishlistItem(variantId: string): Promise<WishlistDto> {
  return wishlistRequest('/wishlist/items', {
    method: 'POST',
    body: JSON.stringify({ variantId }),
  });
}

export function removeWishlistItem(variantId: string): Promise<WishlistDto> {
  return wishlistRequest(`/wishlist/items/${encodeURIComponent(variantId)}`, {
    method: 'DELETE',
  });
}

export function moveWishlistItemToCart(variantId: string): Promise<WishlistDto> {
  return wishlistRequest(`/wishlist/items/${encodeURIComponent(variantId)}/move-to-cart`, {
    method: 'POST',
  });
}
