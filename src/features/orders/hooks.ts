'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth-store';
import {
  cancelMyOrderRequest,
  fetchMyOrderById,
  fetchMyOrders,
  fetchMyReturns,
  fetchReturnReasons,
  submitReturnRequest,
} from './api';

export const orderKeys = {
  all: ['orders'] as const,
  list: (page: number, limit: number) => ['orders', 'list', page, limit] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
  myReturns: () => ['orders', 'returns', 'my'] as const,
  returnReasons: () => ['orders', 'return-reasons'] as const,
};

export function useMyOrders(page = 1, limit = 10) {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: orderKeys.list(page, limit),
    queryFn: () => fetchMyOrders(page, limit),
    enabled: status === 'authenticated',
    staleTime: 30_000,
  });
}

export function useMyOrder(orderId: string) {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => fetchMyOrderById(orderId),
    enabled: status === 'authenticated' && Boolean(orderId),
    retry: (failureCount, error) => {
      const statusCode = (error as { status?: number })?.status;
      if (statusCode === 403 || statusCode === 404) return false;
      return failureCount < 2;
    },
    staleTime: 15_000,
  });
}

export function useCancelOrder(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (reason?: string) => cancelMyOrderRequest(orderId, reason),
    onSuccess: async () => {
      // No optimistic UI per Decision 8: always refetch truth from server
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) }),
        queryClient.invalidateQueries({ queryKey: orderKeys.all }),
      ]);
      const { notify } = await import('@/lib/notify');
      notify.success('Your order has been cancelled.', { id: 'diano:order-cancel' });
    },
  });
}

export function useReturnReasons(enabled = true) {
  return useQuery({
    queryKey: orderKeys.returnReasons(),
    queryFn: fetchReturnReasons,
    enabled,
    staleTime: 300_000,
  });
}

export function useMyReturns() {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: orderKeys.myReturns(),
    queryFn: fetchMyReturns,
    enabled: status === 'authenticated',
    staleTime: 30_000,
  });
}

export function useSubmitReturn(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (payload: {
      items: Array<{ orderItemId: string; quantity: number; reasonId?: string }>;
      reasonId?: string;
      customerNote?: string;
    }) => submitReturnRequest(orderId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderKeys.myReturns() }),
        queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) }),
      ]);
      const { notify } = await import('@/lib/notify');
      notify.success('Return request submitted successfully.', { id: 'diano:return-submit' });
    },
  });
}
