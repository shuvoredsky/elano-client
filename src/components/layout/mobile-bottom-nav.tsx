'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid2X2, Heart, Home, ShoppingBag, User } from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useUiStore } from '@/stores/ui-store';
import { cn } from '@/lib/utils';

const HIDDEN_PREFIXES = [
  '/checkout',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const openMobileMenu = useUiStore((s) => s.openMobileMenu);

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <nav
      aria-label={UI_STRINGS.accessibility.mobileNavLabel}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
    >
      <ul className="grid grid-cols-5">
        <li>
          <Link
            href="/"
            className={cn(
              'flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              isActive('/') ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            <Home className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.mobileNav.home}</span>
          </Link>
        </li>
        <li>
          <button
            type="button"
            onClick={openMobileMenu}
            className="flex min-h-[56px] w-full cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Grid2X2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.mobileNav.categories}</span>
          </button>
        </li>
        <li>
          <Link
            href="/cart"
            className={cn(
              'flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              isActive('/cart') ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.mobileNav.cart}</span>
          </Link>
        </li>
        <li>
          <Link
            href="/account/wishlist"
            className={cn(
              'flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              isActive('/account/wishlist') ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            <Heart className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.mobileNav.wishlist}</span>
          </Link>
        </li>
        <li>
          <Link
            href="/account"
            className={cn(
              'flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              pathname === '/account' ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            <User className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.mobileNav.account}</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
