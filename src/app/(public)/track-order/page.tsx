import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { TrackOrderClient } from '@/features/orders/components/track-order-client';
import { UI_STRINGS } from '@/lib/i18n/strings';

export const metadata: Metadata = {
  title: 'Track Order',
  description: 'Check the current status of your DIANO order using your order number and phone.',
  robots: { index: false, follow: false },
};

export default function TrackOrderPage() {
  return (
    <section className="py-10 sm:py-14">
      <Container>
        <Breadcrumbs
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: 'Track Order' },
          ]}
        />

        <header className="mx-auto mb-8 max-w-xl text-center">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            Track Your Order
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your order number and the mobile number used during checkout to check your
            delivery status.
          </p>
        </header>

        <TrackOrderClient />
      </Container>
    </section>
  );
}
