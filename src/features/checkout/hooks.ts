'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clearCartRequest } from '@/features/cart/api';
import { cartKeys } from '@/features/cart/hooks';
import { EMPTY_CART } from '@/features/cart/schemas';
import {
  applyCheckoutCoupon,
  createCheckoutSession,
  fetchCheckoutSession,
  fetchPaymentStatus,
  fetchShippingMethods,
  initiatePaymentRequest,
  placeOrderRequest,
  removeCheckoutCoupon,
  updateCheckoutCustomerInfo,
  updateCheckoutDeliveryMethod,
  updateCheckoutPaymentMethod,
  updateCheckoutShippingInfo,
} from './api';
import type { CheckoutSessionDto, PaymentProvider } from './types';

export const checkoutKeys = {
  all: ['checkout'] as const,
  session: (sessionId?: string) => ['checkout', 'session', sessionId ?? 'active'] as const,
  shippingMethods: (district: string, subtotal?: string) =>
    ['checkout', 'shipping', district.trim().toLowerCase(), subtotal ?? ''] as const,
  paymentStatus: (orderId: string) => ['checkout', 'payment-status', orderId] as const,
};

export function useCreateCheckoutSession() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: createCheckoutSession,
    onSuccess: (session) => {
      queryClient.setQueryData(checkoutKeys.session(session.sessionId), session);
    },
  });
}

export function useShippingMethods(district: string, subtotal?: string) {
  return useQuery({
    queryKey: checkoutKeys.shippingMethods(district, subtotal),
    queryFn: () => fetchShippingMethods({ district: district || undefined, subtotal }),
    staleTime: 60_000,
  });
}

export function useUpdateDeliveryMethod(sessionId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (code: string) => {
      if (!sessionId) throw new Error('No active checkout session');
      return updateCheckoutDeliveryMethod(sessionId, code);
    },
    onSuccess: (updated: CheckoutSessionDto) => {
      queryClient.setQueryData(checkoutKeys.session(updated.sessionId), updated);
    },
  });
}

export function useUpdatePaymentMethod(sessionId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (provider: PaymentProvider) => {
      if (!sessionId) throw new Error('No active checkout session');
      return updateCheckoutPaymentMethod(sessionId, provider);
    },
    onSuccess: (updated: CheckoutSessionDto) => {
      queryClient.setQueryData(checkoutKeys.session(updated.sessionId), updated);
    },
  });
}

export function useApplyCoupon(sessionId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: async (code: string) => {
      if (!sessionId) throw new Error('No active checkout session');
      const result = await applyCheckoutCoupon(sessionId, code);
      const refreshed = await fetchCheckoutSession(sessionId);
      return { result, session: refreshed };
    },
    onSuccess: ({ result, session }) => {
      queryClient.setQueryData(checkoutKeys.session(session.sessionId), session);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success(`Coupon ${result.couponCode} applied.`, { id: 'diano:checkout-coupon' })
      );
    },
  });
}

export function useRemoveCoupon(sessionId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: async () => {
      if (!sessionId) throw new Error('No active checkout session');
      await removeCheckoutCoupon(sessionId);
      return fetchCheckoutSession(sessionId);
    },
    onSuccess: (session) => {
      queryClient.setQueryData(checkoutKeys.session(session.sessionId), session);
      void import('@/lib/notify').then(({ notify }) =>
        notify.success('Coupon removed.', { id: 'diano:checkout-coupon' })
      );
    },
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: placeOrderRequest,
    onSuccess: async () => {
      // Clear client cache and await server cart clear ONLY after server confirms order creation
      queryClient.setQueryData(cartKeys.detail(), EMPTY_CART);
      try {
        await clearCartRequest();
      } catch {
        // Non-blocking if cart already cleared
      }
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useInitiatePayment() {
  return useMutation({
    meta: { silent: true },
    mutationFn: initiatePaymentRequest,
  });
}

export function usePaymentStatus(orderId: string | null, maxPolls = 6) {
  const [pollCount, setPollCount] = useState(0);
  const query = useQuery({
    queryKey: checkoutKeys.paymentStatus(orderId ?? ''),
    queryFn: async () => {
      const result = await fetchPaymentStatus(orderId!);
      if (result.paymentStatus === 'PENDING' || result.paymentStatus === 'PROCESSING') {
        setPollCount((prev) => prev + 1);
      }
      return result;
    },
    enabled: Boolean(orderId),
    staleTime: 0,
    refetchInterval: (q) => {
      const status = q.state.data?.paymentStatus;
      if ((status === 'PENDING' || status === 'PROCESSING') && q.state.dataUpdateCount < maxPolls) {
        return 3000;
      }
      return false;
    },
  });

  return {
    ...query,
    pollingExhausted: pollCount >= maxPolls,
    recheck: () => {
      setPollCount(0);
      return query.refetch();
    },
  };
}

export {
  updateCheckoutCustomerInfo,
  updateCheckoutShippingInfo,
  updateCheckoutDeliveryMethod,
  updateCheckoutPaymentMethod,
};
