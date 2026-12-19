'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { formatBDT } from '@/lib/money';

export function OrderConfirmationClient() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get('orderNumber')?.trim() || null;
  const method = searchParams.get('method')?.trim() || 'COD';
  const total = searchParams.get('total')?.trim() || null;

  return (
    <div className="mx-auto max-w-lg rounded-md border border-border bg-card p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface text-foreground">
        <CheckCircle2 className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
      </div>

      <h1 className="mt-5 font-heading text-3xl font-medium text-foreground sm:text-4xl">
        Thank You for Your Order
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your order has been received and is being prepared for confirmation.
      </p>

      <dl className="mt-6 space-y-2.5 rounded-md border border-border bg-surface/50 p-4 text-left text-sm">
        {orderNumber ? (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Order Number</dt>
            <dd className="font-semibold text-foreground">{orderNumber}</dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Payment Method</dt>
          <dd className="font-medium text-foreground">
            {method === 'SSLCOMMERZ' ? 'Online Payment (SSLCOMMERZ)' : 'Cash on Delivery (COD)'}
          </dd>
        </div>
        {total ? (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Order Total</dt>
            <dd className="font-semibold text-foreground tabular-nums">{formatBDT(total)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link href="/products" className={buttonVariants({ variant: 'default', size: 'lg' })}>
          Continue Shopping
        </Link>
        <Link href="/track-order" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          Track Order
        </Link>
      </div>
    </div>
  );
}
