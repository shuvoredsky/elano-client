'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CategoryNodeDto } from '@/features/shell/types';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { useCart } from '@/features/cart/hooks';
import { getAccessToken } from '@/lib/api/token-store';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useAuthStore } from '@/stores/auth-store';
import { useUiStore } from '@/stores/ui-store';

const MobileDrawer = dynamic(
  () => import('./mobile-drawer').then((m) => m.MobileDrawer),
  { ssr: false }
);

const LazyMiniCartDrawer = dynamic(
  () => import('@/features/cart/components/mini-cart-drawer').then((m) => m.MiniCartDrawer),
  { ssr: false }
);

interface WishlistSummaryPayload {
  success?: boolean;
  data?: {
    wishlist?: { totalItems?: number; items?: unknown[] };
    items?: unknown[];
    total?: number;
  };
}

export interface HeaderMobileTriggerProps {
  storeName: string;
  categories: CategoryNodeDto[];
}

export function HeaderMobileTrigger({ storeName, categories }: HeaderMobileTriggerProps) {
  const { mobileMenuOpen, setMobileMenuOpen } = useUiStore();

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileMenuOpen(true)}
        aria-label={UI_STRINGS.accessibility.openMenu}
        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-surface lg:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </button>
      {mobileMenuOpen ? (
        <MobileDrawer
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
          storeName={storeName}
          categories={categories}
        />
      ) : null}
    </>
  );
}

export function HeaderActions() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState<number | null>(null);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const authStatus = useAuthStore((s) => s.status);
  const miniCartOpen = useUiStore((s) => s.miniCartOpen);
  const openMiniCart = useUiStore((s) => s.openMiniCart);
  const { data: cart } = useCart();
  const cartCount = cart?.totals.totalItems ?? null;

  const shouldRenderDrawer = drawerMounted || miniCartOpen;

  const prefetchMiniCart = () => {
    void import('@/features/cart/components/mini-cart-drawer');
  };

  useEffect(() => {
    if (authStatus !== 'authenticated') return;
    let active = true;
    const token = getAccessToken();
    fetch('/api/proxy/wishlist/items', {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => (res.ok ? (res.json() as Promise<WishlistSummaryPayload>) : null))
      .then((json) => {
        if (!active || !json) return;
        const count =
          typeof json.data?.total === 'number'
            ? json.data.total
            : Array.isArray(json.data?.items)
              ? json.data.items.length
              : null;
        if (typeof count === 'number') setWishlistCount(count);
      })
      .catch(() => {
        // Keep badge hidden
      });
    return () => {
      active = false;
    };
  }, [authStatus]);

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {searchOpen ? (
        <form
          action="/search"
          method="GET"
          role="search"
          className="hidden items-center gap-1 sm:flex"
        >
          <input
            type="search"
            name="q"
            autoFocus
            placeholder={UI_STRINGS.header.searchPlaceholder}
            aria-label={UI_STRINGS.accessibility.searchLabel}
            className="h-9 w-44 rounded-md border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground lg:w-56"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={UI_STRINGS.accessibility.searchLabel}
          className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-surface hover:text-foreground sm:inline-flex"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
        </button>
      )}

      <ThemeToggle />

      <Link
        href={authStatus === 'authenticated' ? '/account' : '/login'}
        aria-label={UI_STRINGS.header.account}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-surface hover:text-foreground"
      >
        <User className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
      </Link>

      <Link
        href="/wishlist"
        aria-label={UI_STRINGS.header.wishlist}
        className="relative hidden h-9 w-9 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-surface hover:text-foreground sm:inline-flex"
      >
        <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
        {authStatus === 'authenticated' && wishlistCount !== null && wishlistCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
            {wishlistCount > 99 ? '99+' : wishlistCount}
          </span>
        ) : null}
      </Link>

      <button
        type="button"
        onClick={() => {
          setDrawerMounted(true);
          openMiniCart();
        }}
        onMouseEnter={prefetchMiniCart}
        onFocus={prefetchMiniCart}
        aria-label={
          cartCount && cartCount > 0
            ? `${UI_STRINGS.header.cart} (${cartCount})`
            : UI_STRINGS.header.cart
        }
        className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-surface hover:text-foreground"
      >
        <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
        {cartCount !== null && cartCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        ) : null}
      </button>

      {shouldRenderDrawer ? <LazyMiniCartDrawer /> : null}
    </div>
  );
}
