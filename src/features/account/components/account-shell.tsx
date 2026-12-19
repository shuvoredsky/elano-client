'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Heart, LogOut, MapPin, Package, Shield, User } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Skeleton } from '@/components/ui/skeleton';
import { useLogout, useSession } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';

const ACCOUNT_NAV_ITEMS = [
  { href: '/account', label: 'Profile', icon: User, exact: true },
  { href: '/account/orders', label: 'Orders', icon: Package, exact: false },
  { href: '/account/notifications', label: 'Notifications', icon: Bell, exact: false },
  { href: '/account/addresses', label: 'Addresses', icon: MapPin, exact: false },
  { href: '/account/security', label: 'Security', icon: Shield, exact: false },
  { href: '/wishlist', label: 'Wishlist', icon: Heart, exact: false },
] as const;

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, user } = useSession();
  const logout = useLogout();

  useEffect(() => {
    if (status === 'guest') {
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [status, pathname, router]);

  // Show skeleton while restoring session so authenticated users never see a logged-out flash
  if (status === 'unknown' || status === 'guest') {
    return (
      <section className="py-8 sm:py-12">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-4">
              <Skeleton className="h-9 w-56" />
              <Skeleton className="h-64 w-full rounded-md" />
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <div className="mb-6 border-b border-border pb-5">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            My Account
          </h1>
          {user ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {user.name} · {user.email}
            </p>
          ) : null}
        </div>

        {/* Mobile segmented navigation */}
        <nav
          aria-label="Account sections"
          className="mb-6 flex gap-1.5 overflow-x-auto pb-1 lg:hidden"
        >
          {ACCOUNT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:bg-surface'
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium text-muted-foreground hover:border-destructive hover:text-destructive"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:gap-10">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block" aria-label="Account navigation">
            <nav className="sticky top-24 space-y-1">
              {ACCOUNT_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md px-3.5 py-2.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-surface text-foreground'
                        : 'text-muted-foreground hover:bg-surface/60 hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="pt-3">
                <button
                  type="button"
                  disabled={logout.isPending}
                  onClick={() => logout.mutate()}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>{logout.isPending ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </div>
            </nav>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </Container>
    </section>
  );
}
