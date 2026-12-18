import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { CheckoutPageClient } from '@/features/checkout/components/checkout-page-client';
import { UI_STRINGS } from '@/lib/i18n/strings';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <section className="py-8 sm:py-12">
      <Container>
        <Breadcrumbs
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: 'Cart', href: '/cart' },
            { label: 'Checkout' },
          ]}
        />

        <header className="mb-8 space-y-1.5">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            Checkout
          </h1>
          <p className="text-sm text-muted-foreground">
            Complete your order securely and get your favorites delivered.
          </p>
        </header>

        <CheckoutPageClient />
      </Container>
    </section>
  );
}
