import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cartKeys } from '@/features/cart/hooks';
import { wishlistKeys } from '@/features/wishlist/hooks';
import { getAccessToken, notifySessionExpired, setAccessToken } from '@/lib/api/token-store';
import { safeReturnTo } from '@/lib/auth/safe-return-to';
import { useAuthStore } from '@/stores/auth-store';
import { clearUserScopedQueries, useLogin, useLogout } from './hooks';

const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  usePathname: () => '/account',
}));

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  replaceMock.mockReset();
  useAuthStore.getState().clearSession();
});

describe('safeReturnTo', () => {
  it('allows valid same-origin relative paths with query and hash', () => {
    expect(safeReturnTo('/account')).toBe('/account');
    expect(safeReturnTo('/products/panjabi?sort=newest#reviews')).toBe(
      '/products/panjabi?sort=newest#reviews'
    );
    expect(safeReturnTo('/wishlist')).toBe('/wishlist');
  });

  it('blocks open-redirect tricks, protocol-relative URLs, backslashes and auth loops', () => {
    expect(safeReturnTo(null)).toBe('/');
    expect(safeReturnTo('')).toBe('/');
    expect(safeReturnTo('https://evil.com')).toBe('/');
    expect(safeReturnTo('http://evil.com/account')).toBe('/');
    expect(safeReturnTo('//evil.com')).toBe('/');
    expect(safeReturnTo('/\\evil.com')).toBe('/');
    expect(safeReturnTo('javascript:alert(1)')).toBe('/');
    expect(safeReturnTo('/%2f/evil.com')).toBe('/');
    expect(safeReturnTo('/%5cevil.com')).toBe('/');
    expect(safeReturnTo('/login?returnTo=/account')).toBe('/');
    expect(safeReturnTo('/register')).toBe('/');
  });
});

describe('auth login, logout, and 401 expiry', () => {
  it('sets in-memory session, merges guest cart, invalidates queries and redirects safely', async () => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              accessToken: 'tok-123',
              user: { id: 'u1', name: 'Nadia', email: 'nadia@example.com' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              mergedCartId: 'c1',
              itemsCount: 2,
              clampedItems: [
                {
                  variantId: 'v1',
                  requestedQuantity: 5,
                  mergedQuantity: 2,
                  reason: 'CLAMPED_TO_STOCK',
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const { result } = renderHook(() => useLogin('/account/addresses'), {
      wrapper: createWrapper(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ email: 'nadia@example.com', password: 'Password1!' });
    });

    expect(getAccessToken()).toBe('tok-123');
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/proxy/cart/merge',
      expect.objectContaining({ method: 'POST' })
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: cartKeys.all });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: wishlistKeys.all });
    expect(replaceMock).toHaveBeenCalledWith('/account/addresses');
  });

  it('clears user-scoped query caches and redirects home on logout from private route', async () => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    client.setQueryData(cartKeys.detail(), { id: 'c1' });
    client.setQueryData(wishlistKeys.detail(), { id: 'w1' });
    client.setQueryData(['account', 'profile'], { id: 'u1' });
    useAuthStore.getState().setSession('tok-999', {
      id: 'u1',
      name: 'Nadia',
      email: 'nadia@example.com',
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper(client) });

    await act(async () => {
      await result.current.mutateAsync();
    });

    await waitFor(() => {
      expect(getAccessToken()).toBeNull();
      expect(useAuthStore.getState().status).toBe('guest');
      expect(client.getQueryData(cartKeys.detail())).toBeUndefined();
      expect(client.getQueryData(wishlistKeys.detail())).toBeUndefined();
      expect(client.getQueryData(['account', 'profile'])).toBeUndefined();
      expect(replaceMock).toHaveBeenCalledWith('/');
    });
  });

  it('clears session on global 401 session expiry event', () => {
    const client = new QueryClient();
    client.setQueryData(['account', 'profile'], { id: 'u1' });
    setAccessToken('tok-abc');
    useAuthStore.getState().setSession('tok-abc', {
      id: 'u1',
      name: 'Nadia',
      email: 'nadia@example.com',
    });

    notifySessionExpired();
    clearUserScopedQueries(client);

    expect(getAccessToken()).toBeNull();
    expect(useAuthStore.getState().status).toBe('guest');
    expect(client.getQueryData(['account', 'profile'])).toBeUndefined();
  });
});
