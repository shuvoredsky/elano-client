import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mergeGuestCart } from './api';
import { cartKeys, useUpdateCartQuantity } from './hooks';
import { EMPTY_CART, parseCartResponse, parseCartValidationResponse } from './schemas';
import type { CartDto } from './types';

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

const SAMPLE_CART: CartDto = {
  id: 'cart-1',
  userId: null,
  isGuest: true,
  items: [
    {
      id: 'ci-1',
      variantId: 'var-1',
      productId: 'prod-1',
      name: 'Cotton Panjabi — M',
      sku: 'SKU-1',
      quantity: 1,
      price: '1980.00',
      lineTotal: '1980.00',
      compareAtPrice: '2200.00',
      inventoryType: 'READY_STOCK',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/p.jpg',
    },
  ],
  totals: {
    subtotal: '1980.00',
    totalItems: 1,
    distinctItems: 1,
  },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('cart mappers', () => {
  it('parses real backend wrapped cart envelope and strips unsafe thumbnail URLs', () => {
    const parsed = parseCartResponse({
      cart: {
        id: 'c1',
        userId: null,
        isGuest: true,
        items: [
          {
            id: 'i1',
            variantId: 'v1',
            productId: 'p1',
            name: 'Linen Blazer — S',
            sku: 'LB-S',
            quantity: 2,
            price: '1250.00',
            lineTotal: '2500.00',
            compareAtPrice: null,
            inventoryType: 'READY_STOCK',
            thumbnailUrl: 'javascript:alert(1)',
          },
        ],
        totals: { subtotal: '2500.00', totalItems: 2, distinctItems: 1 },
      },
    });

    expect(parsed.id).toBe('c1');
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]?.lineTotal).toBe('2500.00');
    expect(parsed.items[0]?.thumbnailUrl).toBeNull();
    expect(parsed.totals.subtotal).toBe('2500.00');
  });

  it('falls back to EMPTY_CART on malformed payloads and parses validation issues', () => {
    expect(parseCartResponse(null)).toEqual(EMPTY_CART);

    const validation = parseCartValidationResponse({
      isValid: false,
      issues: [
        {
          variantId: 'v1',
          issue: 'INSUFFICIENT_STOCK',
          message: 'Only 2 left',
          availableQuantity: 2,
          requestedQuantity: 4,
        },
      ],
      updatedTotals: { subtotal: '2500.00', totalItems: 2, distinctItems: 1 },
    });
    expect(validation.isValid).toBe(false);
    expect(validation.issues[0]?.availableQuantity).toBe(2);
  });
});

describe('useUpdateCartQuantity optimistic rollback', () => {
  it('rolls back cached quantity when the server rejects with 409 stock conflict', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    queryClient.setQueryData(cartKeys.detail(), SAMPLE_CART);

    let rejectFetch!: (value: Response) => void;
    const fetchPromise = new Promise<Response>((resolve) => {
      rejectFetch = resolve;
    });

    vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(fetchPromise);

    const { result } = renderHook(() => useUpdateCartQuantity(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate({
        variantId: 'var-1',
        quantity: 5,
        productName: 'Cotton Panjabi — M',
      });
    });

    // Optimistic quantity applied immediately without altering server money strings
    await waitFor(() => {
      const cached = queryClient.getQueryData<CartDto>(cartKeys.detail());
      expect(cached?.items[0]?.quantity).toBe(5);
      expect(cached?.totals.subtotal).toBe('1980.00');
    });

    // Server rejects with 409
    act(() => {
      rejectFetch(
        new Response(
          JSON.stringify({
            success: false,
            message: 'Insufficient stock',
            availableQuantity: 1,
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        )
      );
    });

    // Rolled back to original server snapshot
    await waitFor(() => {
      const cached = queryClient.getQueryData<CartDto>(cartKeys.detail());
      expect(cached?.items[0]?.quantity).toBe(1);
      expect(cached?.totals.totalItems).toBe(1);
    });
  });
});

describe('mergeGuestCart', () => {
  it('posts to /api/proxy/cart/merge and returns clamped items summary', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            mergedCartId: 'user-cart-9',
            itemsCount: 3,
            clampedItems: [
              {
                variantId: 'var-1',
                requestedQuantity: 12,
                mergedQuantity: 10,
                reason: 'CLAMPED_TO_LIMIT',
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const res = await mergeGuestCart();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/proxy/cart/merge',
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
    expect(res?.mergedCartId).toBe('user-cart-9');
    expect(res?.clampedItems).toHaveLength(1);
    expect(res?.clampedItems[0]?.reason).toBe('CLAMPED_TO_LIMIT');
  });
});
