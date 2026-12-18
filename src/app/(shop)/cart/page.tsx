import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { CartPageClient } from '@/features/cart/components/cart-page-client';
import { UI_STRINGS } from '@/lib/i18n/strings';

export const metadata: Metadata = {
  title: 'Shopping Cart',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <section className="py-8 sm:py-12">
      <Container>
        <Breadcrumbs
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: 'Shopping Cart' },
          ]}
        />
        <CartPageClient />
      </Container>
    </section>
  );
}
