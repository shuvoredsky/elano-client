'use client';

import { Heart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { getAccessToken } from '@/lib/api/token-store';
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
  const [saved, setSaved] = useState(initialSaved);
  const pendingRef = useRef(false);

  async function handleToggle() {
    if (pendingRef.current) return;

    if (authStatus !== 'authenticated') {
      const { notify } = await import('@/lib/notify');
      notify.info(UI_STRINGS.toasts.signInForWishlist, {
        id: 'diano:wishlist-signin',
        action: {
          label: UI_STRINGS.toasts.signInAction,
          onClick: () => router.push(`/login?returnTo=${encodeURIComponent(productHref)}`),
        },
      });
      return;
    }

    pendingRef.current = true;
    const nextSaved = !saved;
    setSaved(nextSaved);

    try {
      const token = getAccessToken();
      const url = nextSaved
        ? '/api/proxy/wishlist/items'
        : `/api/proxy/wishlist/items/${encodeURIComponent(variantId)}`;
      const res = await fetch(url, {
        method: nextSaved ? 'POST' : 'DELETE',
        credentials: 'include',
        headers: {
          ...(nextSaved ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(nextSaved ? { body: JSON.stringify({ variantId }) } : {}),
      });

      const { notify } = await import('@/lib/notify');
      if (!res.ok) {
        setSaved(!nextSaved);
        notify.error(UI_STRINGS.errors.genericErrorDescription, { id: `diano:wl:${variantId}` });
        return;
      }

      notify.success(
        nextSaved ? UI_STRINGS.toasts.wishlistAdded : UI_STRINGS.toasts.wishlistRemoved,
        { id: `diano:wl:${variantId}` }
      );
    } catch {
      setSaved(!nextSaved);
      const { notify } = await import('@/lib/notify');
      notify.error(UI_STRINGS.errors.networkOffline, { id: `diano:wl:${variantId}` });
    } finally {
      pendingRef.current = false;
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={saved}
      aria-label={
        saved ? UI_STRINGS.home.removeFromWishlist : UI_STRINGS.home.saveToWishlist
      }
      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background"
    >
      <Heart
        className={cn('h-4 w-4', saved && 'fill-foreground text-foreground')}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </button>
  );
}
