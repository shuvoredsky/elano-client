import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Container } from '@/components/common/container';
import { Skeleton } from '@/components/ui/skeleton';
import { PaymentResultClient } from '@/features/checkout/components/payment-result-client';

export const metadata: Metadata = {
  title: 'Payment Status',
  robots: { index: false, follow: false },
};

export default function PaymentResultPage() {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <Suspense
          fallback={
            <div className="mx-auto max-w-lg space-y-4 rounded-md border border-border bg-card p-8">
              <Skeleton className="mx-auto h-12 w-12 rounded-full" />
              <Skeleton className="mx-auto h-8 w-52" />
              <Skeleton className="h-24 w-full" />
            </div>
          }
        >
          <PaymentResultClient />
        </Suspense>
      </Container>
    </section>
  );
}
