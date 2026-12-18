import type { Metadata } from 'next';
import { Heart } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { WishlistPageClient } from '@/features/wishlist/components/wishlist-page-client';
import { UI_STRINGS } from '@/lib/i18n/strings';

export const metadata: Metadata = {
  title: UI_STRINGS.wishlist.title,
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <section className="py-8 sm:py-12">
      <Container>
        <Breadcrumbs
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: UI_STRINGS.header.wishlist },
          ]}
        />

        <header className="mb-8 space-y-2">
          <div className="flex items-center gap-2.5">
            <Heart className="h-6 w-6 text-foreground" strokeWidth={1.5} aria-hidden="true" />
            <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {UI_STRINGS.wishlist.title}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">{UI_STRINGS.wishlist.subtitle}</p>
        </header>

        <WishlistPageClient />
      </Container>
    </section>
  );
}
