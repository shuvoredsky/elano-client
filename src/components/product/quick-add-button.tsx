'use client';

import { Loader2, ShoppingBag } from 'lucide-react';
import { useRef, useState } from 'react';
import { getAccessToken } from '@/lib/api/token-store';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface QuickAddButtonProps {
  variantId: string;
  productName: string;
}

export function QuickAddButton({ variantId, productName }: QuickAddButtonProps) {
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  async function handleAdd() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);

    try {
      const token = getAccessToken();
      const res = await fetch('/api/proxy/cart/items', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ variantId, quantity: 1 }),
      });

      const { notify } = await import('@/lib/notify');
      if (!res.ok) {
        notify.error(UI_STRINGS.toasts.addToCartFailed, { id: `diano:cart:${variantId}` });
        return;
      }

      notify.success(UI_STRINGS.toasts.addedToCart, {
        id: `diano:cart:${variantId}`,
        description: productName,
      });
    } catch {
      const { notify } = await import('@/lib/notify');
      notify.error(UI_STRINGS.errors.networkOffline, { id: `diano:cart:${variantId}` });
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={pending}
      className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{UI_STRINGS.home.adding}</span>
        </>
      ) : (
        <>
          <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span>{UI_STRINGS.home.addToBag}</span>
        </>
      )}
    </button>
  );
}
