'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { cartKeys } from '@/features/cart/hooks';
import { wishlistKeys } from '@/features/wishlist/hooks';
import { onSessionExpired } from '@/lib/api/token-store';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Restores session silently via `/api/auth/refresh` on app load and handles
 * global 401 expiry events cleanly without pulling Zod or Axios into the shell.
 */
export function SessionBootstrap() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    void useAuthStore.getState().restoreSession();
  }, []);

  useEffect(() => {
    return onSessionExpired(() => {
      useAuthStore.getState().clearSession();
      queryClient.removeQueries({ queryKey: cartKeys.all });
      queryClient.removeQueries({ queryKey: wishlistKeys.all });
      queryClient.removeQueries({ queryKey: ['account'] });

      void import('@/lib/notify').then(({ notify }) =>
        notify.error(UI_STRINGS.errors.sessionExpired, { id: 'diano:session-expired' })
      );

      if (pathname.startsWith('/account')) {
        router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
      }
    });
  }, [pathname, queryClient, router]);

  return null;
}
