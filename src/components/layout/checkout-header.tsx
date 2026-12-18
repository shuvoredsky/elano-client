import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';
import { getSiteConfig } from '@/features/shell/api';
import { Container } from '@/components/common/container';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { UI_STRINGS } from '@/lib/i18n/strings';

export async function CheckoutHeader() {
  const siteConfig = await getSiteConfig();

  return (
    <header className="border-b border-border bg-background">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{UI_STRINGS.checkout.backToCart}</span>
        </Link>

        <Link
          href="/"
          className="font-serif text-xl font-medium tracking-[0.14em] text-foreground uppercase sm:text-2xl"
        >
          {siteConfig.storeName}
        </Link>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden sm:inline">{UI_STRINGS.checkout.secureCheckout}</span>
          <ThemeToggle />
        </div>
      </Container>
    </header>
  );
}
