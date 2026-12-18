import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Container } from '@/components/common/container';
import { Skeleton } from '@/components/ui/skeleton';
import { OrderConfirmationClient } from '@/features/checkout/components/order-confirmation-client';

export const metadata: Metadata = {
  title: 'Order Confirmed',
  robots: { index: false, follow: false },
};

export default function CheckoutConfirmationPage() {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <Suspense
          fallback={
            <div className="mx-auto max-w-lg space-y-4 rounded-md border border-border bg-card p-8">
              <Skeleton className="mx-auto h-14 w-14 rounded-full" />
              <Skeleton className="mx-auto h-8 w-56" />
              <Skeleton className="h-28 w-full" />
            </div>
          }
        >
          <OrderConfirmationClient />
        </Suspense>
      </Container>
    </section>
  );
}
