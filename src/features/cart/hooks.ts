'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error-class';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useUiStore } from '@/stores/ui-store';
import {
  addCartItem,
  clearCartRequest,
  fetchCart,
  removeCartItem,
  updateCartItemQuantity,
  validateCartRequest,
} from './api';
import { EMPTY_CART } from './schemas';
import type { CartDto } from './types';

export const cartKeys = {
  all: ['cart'] as const,
  detail: () => ['cart', 'detail'] as const,
};

// Serializes per-variant quantity updates so rapid clicks never race out of order
const variantQueues = new Map<string, Promise<unknown>>();

function enqueueVariantTask<T>(variantId: string, task: () => Promise<T>): Promise<T> {
  const previous = variantQueues.get(variantId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  variantQueues.set(variantId, next);
  const cleanup = () => {
    if (variantQueues.get(variantId) === next) {
      variantQueues.delete(variantId);
    }
  };
  next.then(cleanup, cleanup);
  return next;
}

export function formatCartStockError(error: unknown, productName?: string): string {
  if (error instanceof ApiError) {
    const details = error.details as
      | { availableQuantity?: unknown; available?: unknown }
      | undefined;
    const avail =
      typeof details?.availableQuantity === 'number'
        ? details.availableQuantity
        : typeof details?.available === 'number'
          ? details.available
          : null;

    if (error.status === 409 || /stock|quantity|limit/i.test(error.message)) {
      if (avail !== null && productName) {
        return avail === 0
          ? `${productName} is currently out of stock.`
          : `Only ${avail} of ${productName} available in stock.`;
      }
      if (error.message && !/internal|prisma|sql/i.test(error.message)) {
        return productName ? `${productName}: ${error.message}` : error.message;
      }
    }
  }
  return mapApiErrorToUserMessage(error);
}

export function useCart() {
  return useQuery<CartDto>({
    queryKey: cartKeys.detail(),
    queryFn: fetchCart,
    staleTime: 30_000,
  });
}

export interface AddToCartInput {
  variantId: string;
  quantity: number;
  productName?: string;
  openDrawer?: boolean;
}

export function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: ({ variantId, quantity }: AddToCartInput) =>
      addCartItem({ variantId, quantity }),
    onSuccess: (cart, variables) => {
      queryClient.setQueryData(cartKeys.detail(), cart);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(UI_STRINGS.toasts.addedToCart, {
          id: `cart-add-${variables.variantId}`,
        })
      );
      if (variables.openDrawer !== false) {
        useUiStore.getState().openMiniCart();
      }
    },
    onError: (error, variables) => {
      const msg = formatCartStockError(error, variables.productName);
      void import('@/lib/notify').then(({ notify }) =>
        notify.error(msg, { id: `cart-add-err-${variables.variantId}` })
      );
    },
  });
}

export interface UpdateQuantityInput {
  variantId: string;
  quantity: number;
  productName?: string;
}

export function useUpdateCartQuantity() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: ({ variantId, quantity }: UpdateQuantityInput) =>
      enqueueVariantTask(variantId, () => updateCartItemQuantity({ variantId, quantity })),
    onMutate: async ({ variantId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: cartKeys.detail() });
      const previous = queryClient.getQueryData<CartDto>(cartKeys.detail());

      if (previous) {
        // Update ONLY quantities optimistically; never compute money on client
        const nextItems = previous.items.map((item) =>
          item.variantId === variantId ? { ...item, quantity } : item
        );
        const nextTotalItems = nextItems.reduce((sum, item) => sum + item.quantity, 0);
        queryClient.setQueryData<CartDto>(cartKeys.detail(), {
          ...previous,
          items: nextItems,
          totals: {
            ...previous.totals,
            totalItems: nextTotalItems,
          },
        });
      }

      return { previous };
    },
    onError: (error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(cartKeys.detail(), context.previous);
      }
      const msg = formatCartStockError(error, variables.productName);
      void import('@/lib/notify').then(({ notify }) =>
        notify.error(msg, { id: `cart-qty-${variables.variantId}` })
      );
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(cartKeys.detail(), serverCart);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: ({ variantId }: { variantId: string }) =>
      enqueueVariantTask(variantId, () => removeCartItem(variantId)),
    onMutate: async ({ variantId }) => {
      await queryClient.cancelQueries({ queryKey: cartKeys.detail() });
      const previous = queryClient.getQueryData<CartDto>(cartKeys.detail());

      if (previous) {
        const nextItems = previous.items.filter((item) => item.variantId !== variantId);
        const nextTotalItems = nextItems.reduce((sum, item) => sum + item.quantity, 0);
        queryClient.setQueryData<CartDto>(cartKeys.detail(), {
          ...previous,
          items: nextItems,
          totals: {
            ...previous.totals,
            totalItems: nextTotalItems,
            distinctItems: nextItems.length,
          },
        });
      }

      return { previous };
    },
    onError: (error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(cartKeys.detail(), context.previous);
      }
      const msg = mapApiErrorToUserMessage(error);
      void import('@/lib/notify').then(({ notify }) =>
        notify.error(msg, { id: `cart-rem-${variables.variantId}` })
      );
    },
    onSuccess: (serverCart, variables) => {
      queryClient.setQueryData(cartKeys.detail(), serverCart);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(UI_STRINGS.toasts.cartItemRemoved, {
          id: `cart-rem-${variables.variantId}`,
        })
      );
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: clearCartRequest,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: cartKeys.detail() });
      const previous = queryClient.getQueryData<CartDto>(cartKeys.detail());
      queryClient.setQueryData<CartDto>(cartKeys.detail(), EMPTY_CART);
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(cartKeys.detail(), context.previous);
      }
      const msg = mapApiErrorToUserMessage(error);
      void import('@/lib/notify').then(({ notify }) => notify.error(msg, { id: 'cart-clear' }));
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(cartKeys.detail(), serverCart);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(UI_STRINGS.toasts.cartCleared, { id: 'cart-clear' })
      );
    },
  });
}

export function useValidateCart() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: validateCartRequest,
    onSuccess: (result) => {
      const current = queryClient.getQueryData<CartDto>(cartKeys.detail());
      if (current && result.updatedTotals) {
        queryClient.setQueryData<CartDto>(cartKeys.detail(), {
          ...current,
          totals: result.updatedTotals,
        });
      }
    },
  });
}
