import Link from 'next/link';
import type { ReactNode } from 'react';
import { getSiteConfig } from '@/features/shell/api';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Providers } from '@/lib/query/providers';

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const siteConfig = await getSiteConfig();

  return (
    <Providers>
      <div className="grid min-h-screen grid-cols-1 bg-background text-foreground lg:grid-cols-2">
        {/* Left editorial warm sand panel (desktop only) */}
        <div className="hidden flex-col justify-between border-r border-border bg-surface p-12 lg:flex">
          <Link
            href="/"
            className="font-serif text-2xl font-medium tracking-[0.14em] text-foreground uppercase"
          >
            {siteConfig.storeName}
          </Link>
          <div className="max-w-md space-y-3">
            <p className="font-serif text-4xl leading-tight font-medium text-foreground">
              {siteConfig.tagline || 'Timeless Style. Modern Elegance.'}
            </p>
            <p className="text-sm text-muted-foreground">
              Sign in or create an account to manage your wishlist, track orders, and check out faster.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} {siteConfig.storeName}
          </p>
        </div>

        {/* Right form column */}
        <div className="flex flex-col">
          <header className="flex h-16 items-center justify-between border-b border-border px-6 lg:border-b-0">
            <Link
              href="/"
              className="font-serif text-xl font-medium tracking-[0.14em] text-foreground uppercase lg:hidden"
            >
              {siteConfig.storeName}
            </Link>
            <div className="ml-auto">
              <ThemeToggle />
            </div>
          </header>
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-10 focus:outline-none"
          >
            {children}
          </main>
        </div>
      </div>
    </Providers>
  );
}
