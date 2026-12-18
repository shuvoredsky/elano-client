'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartKeys } from '@/features/cart/hooks';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useAuthStore } from '@/stores/auth-store';
import {
  addWishlistItem,
  fetchWishlist,
  moveWishlistItemToCart,
  removeWishlistItem,
} from './api';
import { EMPTY_WISHLIST } from './schemas';
import type { WishlistDto } from './types';

export const wishlistKeys = {
  all: ['wishlist'] as const,
  detail: () => ['wishlist', 'detail'] as const,
};

/**
 * Fetches the authenticated customer's wishlist.
 * Strictly disabled for guests (zero network calls when unauthenticated).
 */
export function useWishlist() {
  const authStatus = useAuthStore((s) => s.status);

  return useQuery<WishlistDto>({
    queryKey: wishlistKeys.detail(),
    queryFn: fetchWishlist,
    enabled: authStatus === 'authenticated',
    staleTime: 60_000,
  });
}

export function useAddToWishlist() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: (variantId: string) => addWishlistItem(variantId),
    onMutate: async (variantId) => {
      await queryClient.cancelQueries({ queryKey: wishlistKeys.detail() });
      const previous = queryClient.getQueryData<WishlistDto>(wishlistKeys.detail());
      const base = previous ?? EMPTY_WISHLIST;

      if (!base.items.some((item) => item.variantId === variantId)) {
        const optimisticItems = [
          ...base.items,
          {
            id: `optimistic-${variantId}`,
            productId: '',
            variantId,
            productName: '',
            variantName: null,
            sku: null,
            price: null,
            compareAtPrice: null,
            thumbnailUrl: null,
            inventoryType: 'READY_STOCK',
            isAvailable: true,
            createdAt: new Date().toISOString(),
          },
        ];
        queryClient.setQueryData<WishlistDto>(wishlistKeys.detail(), {
          ...base,
          totalItems: optimisticItems.length,
          items: optimisticItems,
        });
      }

      return { previous };
    },
    onError: (error, variantId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(wishlistKeys.detail(), context.previous);
      }
      const msg = mapApiErrorToUserMessage(error);
      void import('@/lib/notify').then(({ notify }) =>
        notify.error(msg, { id: `wl-add-${variantId}` })
      );
    },
    onSuccess: (serverWishlist, variantId) => {
      queryClient.setQueryData(wishlistKeys.detail(), serverWishlist);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(UI_STRINGS.toasts.wishlistAdded, { id: `wl-add-${variantId}` })
      );
    },
  });
}

export function useRemoveFromWishlist() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: (variantId: string) => removeWishlistItem(variantId),
    onMutate: async (variantId) => {
      await queryClient.cancelQueries({ queryKey: wishlistKeys.detail() });
      const previous = queryClient.getQueryData<WishlistDto>(wishlistKeys.detail());

      if (previous) {
        const nextItems = previous.items.filter(
          (item) => item.variantId !== variantId && item.productId !== variantId
        );
        queryClient.setQueryData<WishlistDto>(wishlistKeys.detail(), {
          ...previous,
          totalItems: nextItems.length,
          items: nextItems,
        });
      }

      return { previous };
    },
    onError: (error, variantId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(wishlistKeys.detail(), context.previous);
      }
      const msg = mapApiErrorToUserMessage(error);
      void import('@/lib/notify').then(({ notify }) =>
        notify.error(msg, { id: `wl-rem-${variantId}` })
      );
    },
    onSuccess: (serverWishlist, variantId) => {
      queryClient.setQueryData(wishlistKeys.detail(), serverWishlist);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(UI_STRINGS.toasts.wishlistRemoved, { id: `wl-rem-${variantId}` })
      );
    },
  });
}

/**
 * Moves a wishlist item to the user's cart.
 * Item leaves the wishlist ONLY after server success (no premature optimistic removal).
 */
export function useMoveWishlistToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: (variantId: string) => moveWishlistItemToCart(variantId),
    onSuccess: (serverWishlist, variantId) => {
      queryClient.setQueryData(wishlistKeys.detail(), serverWishlist);
      void queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(UI_STRINGS.toasts.wishlistMovedToCart, { id: `wl-move-${variantId}` })
      );
    },
    onError: (error, variantId) => {
      const msg = mapApiErrorToUserMessage(error);
      void import('@/lib/notify').then(({ notify }) =>
        notify.error(msg || UI_STRINGS.toasts.wishlistMoveFailed, { id: `wl-move-${variantId}` })
      );
    },
  });
}
