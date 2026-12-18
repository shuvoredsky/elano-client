import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth-store';
import { useRemoveFromWishlist, useWishlist, wishlistKeys } from './hooks';
import { parseWishlistResponse } from './schemas';
import type { WishlistDto } from './types';

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

const SAMPLE_WISHLIST: WishlistDto = {
  id: 'wl-1',
  userId: 'u-1',
  totalItems: 1,
  items: [
    {
      id: 'wi-1',
      productId: 'p-1',
      variantId: 'v-1',
      productName: 'Linen Blazer',
      variantName: 'Beige / M',
      sku: 'LB-M',
      price: '3200.00',
      compareAtPrice: '3800.00',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/blazer.jpg',
      inventoryType: 'READY_STOCK',
      isAvailable: true,
      createdAt: '2026-12-18T10:00:00.000Z',
    },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
  useAuthStore.setState({ status: 'guest', user: null });
});

describe('wishlist mappers', () => {
  it('parses both standard GET envelope and move-to-cart nested envelope', () => {
    const standard = parseWishlistResponse({ wishlist: SAMPLE_WISHLIST });
    expect(standard.totalItems).toBe(1);
    expect(standard.items[0]?.productName).toBe('Linen Blazer');

    const moved = parseWishlistResponse({
      wishlist: { wishlist: { ...SAMPLE_WISHLIST, totalItems: 0, items: [] } },
      cartItemAdded: true,
    });
    expect(moved.totalItems).toBe(0);
    expect(moved.items).toHaveLength(0);
  });
});

describe('useWishlist guest guard and rollback', () => {
  it('does not fetch wishlist when user is a guest', async () => {
    useAuthStore.setState({ status: 'guest', user: null });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const client = new QueryClient();

    renderHook(() => useWishlist(), { wrapper: createWrapper(client) });

    await new Promise((r) => setTimeout(r, 50));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rolls back optimistic removal when server returns an error', async () => {
    const client = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    client.setQueryData(wishlistKeys.detail(), SAMPLE_WISHLIST);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false, message: 'Server error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const { result } = renderHook(() => useRemoveFromWishlist(), {
      wrapper: createWrapper(client),
    });

    act(() => {
      result.current.mutate('v-1');
    });

    await waitFor(() => {
      const cached = client.getQueryData<WishlistDto>(wishlistKeys.detail());
      expect(cached?.items).toHaveLength(1);
    });
  });
});
