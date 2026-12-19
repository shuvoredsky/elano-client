'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { mergeGuestCart } from '@/features/cart/api';
import { cartKeys } from '@/features/cart/hooks';
import { wishlistKeys } from '@/features/wishlist/hooks';
import { safeReturnTo } from '@/lib/auth/safe-return-to';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/stores/auth-store';
import {
  changePasswordRequest,
  fetchLoginHistory,
  forgotPasswordRequest,
  loginRequest,
  logoutAllRequest,
  logoutRequest,
  registerRequest,
  resetPasswordRequest,
  verifyEmailRequest,
} from './api';

export const authKeys = {
  all: ['auth'] as const,
  loginHistory: () => ['auth', 'login-history'] as const,
};

export function useSession() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  return {
    status,
    user,
    isAuthenticated: status === 'authenticated',
    isLoading: status === 'unknown',
  };
}

export function clearUserScopedQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.removeQueries({ queryKey: cartKeys.all });
  queryClient.removeQueries({ queryKey: wishlistKeys.all });
  queryClient.removeQueries({ queryKey: ['account'] });
  queryClient.removeQueries({ queryKey: ['orders'] });
  queryClient.removeQueries({ queryKey: ['notifications'] });
  queryClient.removeQueries({ queryKey: authKeys.all });
}

export function useLogin(returnToParam?: string | null) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    meta: { silent: true },
    mutationFn: loginRequest,
    onSuccess: async (session) => {
      setSession(session.accessToken, session.user);

      // Merge any guest cart items into the customer's cart
      try {
        const mergeResult = await mergeGuestCart();
        if (mergeResult && mergeResult.clampedItems.length > 0) {
          const count = mergeResult.clampedItems.length;
          const { notify } = await import('@/lib/notify');
          notify.info(
            `Your bag was merged. ${count} ${count === 1 ? 'item quantity was' : 'item quantities were'} adjusted to match available stock or item limits.`,
            { id: 'diano:cart-merge-clamped' }
          );
        }
      } catch {
        // Non-blocking: user is still logged in if guest cart was empty/missing
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cartKeys.all }),
        queryClient.invalidateQueries({ queryKey: wishlistKeys.all }),
      ]);

      const { notify } = await import('@/lib/notify');
      notify.success(`Welcome back${session.user.name ? `, ${session.user.name}` : ''}!`, {
        id: 'diano:auth-login',
      });

      router.replace(safeReturnTo(returnToParam));
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    meta: { silent: true },
    mutationFn: registerRequest,
    onSuccess: async (session) => {
      setSession(session.accessToken, session.user);

      try {
        const mergeResult = await mergeGuestCart();
        if (mergeResult && mergeResult.clampedItems.length > 0) {
          const count = mergeResult.clampedItems.length;
          const { notify } = await import('@/lib/notify');
          notify.info(
            `Your bag was merged. ${count} ${count === 1 ? 'item quantity was' : 'item quantities were'} adjusted to match available stock or item limits.`,
            { id: 'diano:cart-merge-clamped' }
          );
        }
      } catch {
        // Non-blocking
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cartKeys.all }),
        queryClient.invalidateQueries({ queryKey: wishlistKeys.all }),
      ]);

      const { notify } = await import('@/lib/notify');
      notify.success('Account created! Please check your email to verify your address.', {
        id: 'diano:auth-register',
      });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    meta: { silent: true },
    mutationFn: logoutRequest,
    onSettled: async () => {
      clearSession();
      clearUserScopedQueries(queryClient);
      const { notify } = await import('@/lib/notify');
      notify.success('You have been signed out.', { id: 'diano:auth-logout' });

      if (pathname.startsWith('/account') || pathname.startsWith('/checkout')) {
        router.replace('/');
      }
    },
  });
}

export function useLogoutAll() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    meta: { silent: true },
    mutationFn: logoutAllRequest,
    onSuccess: async () => {
      clearSession();
      clearUserScopedQueries(queryClient);
      const { notify } = await import('@/lib/notify');
      notify.success('Signed out of all devices.', { id: 'diano:auth-logout-all' });
      router.replace('/login');
    },
    onError: async (error) => {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(error), { id: 'diano:auth-logout-all-err' });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    meta: { silent: true },
    mutationFn: forgotPasswordRequest,
  });
}

export function useResetPassword() {
  return useMutation({
    meta: { silent: true },
    mutationFn: resetPasswordRequest,
  });
}

export function useVerifyEmail() {
  return useMutation({
    meta: { silent: true },
    mutationFn: verifyEmailRequest,
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    meta: { silent: true },
    mutationFn: changePasswordRequest,
    onSuccess: async () => {
      // Backend revokes all sessions on password change
      clearSession();
      clearUserScopedQueries(queryClient);
      const { notify } = await import('@/lib/notify');
      notify.success('Password updated. For your security, please sign in again.', {
        id: 'diano:auth-change-pw',
      });
      router.replace('/login');
    },
  });
}

export function useLoginHistory() {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: authKeys.loginHistory(),
    queryFn: fetchLoginHistory,
    enabled: status === 'authenticated',
    staleTime: 60_000,
  });
}
