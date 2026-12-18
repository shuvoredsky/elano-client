'use client';

import { Heart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useAddToWishlist,
  useRemoveFromWishlist,
  useWishlist,
} from '@/features/wishlist/hooks';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/utils';

export interface WishlistHeartButtonProps {
  variantId: string;
  productHref: string;
  initialSaved?: boolean;
}

export function WishlistHeartButton({
  variantId,
  productHref,
  initialSaved = false,
}: WishlistHeartButtonProps) {
  const router = useRouter();
  const authStatus = useAuthStore((s) => s.status);
  const { data: wishlist } = useWishlist();
  const addMutation = useAddToWishlist();
  const removeMutation = useRemoveFromWishlist();

  const saved =
    authStatus === 'authenticated'
      ? wishlist
        ? wishlist.items.some((item) => item.variantId === variantId)
        : initialSaved
      : false;

  const isPending = addMutation.isPending || removeMutation.isPending;

  function handleToggle() {
    if (isPending) return;

    if (authStatus !== 'authenticated') {
      void import('@/lib/notify').then(({ notify }) =>
        notify.info(UI_STRINGS.toasts.signInForWishlist, {
          id: 'diano:wishlist-signin',
          action: {
            label: UI_STRINGS.toasts.signInAction,
            onClick: () => router.push(`/login?returnTo=${encodeURIComponent(productHref)}`),
          },
        })
      );
      return;
    }

    if (saved) {
      removeMutation.mutate(variantId);
    } else {
      addMutation.mutate(variantId);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-pressed={saved}
      aria-label={
        saved ? UI_STRINGS.home.removeFromWishlist : UI_STRINGS.home.saveToWishlist
      }
      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background disabled:opacity-60"
    >
      <Heart
        className={cn('h-4 w-4', saved && 'fill-foreground text-foreground')}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </button>
  );
}
