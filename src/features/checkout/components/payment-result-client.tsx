'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { QueryErrorState } from '@/components/common/query-error-state';
import { Button, buttonVariants } from '@/components/ui/button';
import { formatBDT } from '@/lib/money';
import { classifyCheckoutError } from '../errors';
import { useInitiatePayment, usePaymentStatus } from '../hooks';

const MAX_POLLS = 6;

/**
 * Server-verified payment outcome page (`/payment/result`).
 * NEVER trusts `?status=` query params from the redirect URL — always reads
 * truth exclusively from `GET /api/proxy/payments/:orderId/status`.
 */
export function PaymentResultClient() {
  const searchParams = useSearchParams();
  // Read ONLY orderId; intentionally ignore any client-tamperable `status` query param
  const orderId = searchParams.get('orderId')?.trim() || null;

  const [retryError, setRetryError] = useState<string | null>(null);

  const statusQuery = usePaymentStatus(orderId, MAX_POLLS);
  const initiatePayment = useInitiatePayment();

  const paymentStatus = statusQuery.data?.paymentStatus ?? null;
  const isPending = paymentStatus === 'PENDING' || paymentStatus === 'PROCESSING';

  if (!orderId) {
    return (
      <div className="mx-auto max-w-lg rounded-md border border-border bg-card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-heading text-3xl font-medium text-foreground">
          Payment Reference Missing
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We could not verify a payment without an order reference.
        </p>
        <div className="mt-6">
          <Link href="/products" className={buttonVariants({ variant: 'default' })}>
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (statusQuery.isLoading) {
    return (
      <div className="mx-auto max-w-lg rounded-md border border-border bg-card p-8 text-center">
        <Loader2 className="mx-auto h-9 w-9 animate-spin text-foreground" aria-hidden="true" />
        <h1 className="mt-4 font-heading text-2xl font-medium text-foreground">
          Verifying Your Payment
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Checking payment status directly with our server…
        </p>
      </div>
    );
  }

  if (statusQuery.isError || !statusQuery.data) {
    return (
      <div className="mx-auto max-w-lg">
        <QueryErrorState
          message={classifyCheckoutError(statusQuery.error).message}
          onRetry={() => void statusQuery.refetch()}
        />
      </div>
    );
  }

  const data = statusQuery.data;
  const latestPayment = data.payments[data.payments.length - 1] ?? null;
  const isPaid = data.paymentStatus === 'PAID' || data.paymentStatus === 'COMPLETED';
  const isCancelled = data.paymentStatus === 'CANCELLED';
  const isFailed = data.paymentStatus === 'FAILED';

  const handleRetryPayment = async () => {
    setRetryError(null);
    try {
      const res = await initiatePayment.mutateAsync(data.orderId);
      window.location.assign(res.gatewayUrl);
    } catch (err) {
      const msg = classifyCheckoutError(err).message;
      setRetryError(msg);
      const { notify } = await import('@/lib/notify');
      notify.error(msg, { id: 'diano:payment-retry-err' });
    }
  };

  if (isPaid) {
    return (
      <div className="mx-auto max-w-lg rounded-md border border-border bg-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface text-foreground">
          <CheckCircle2 className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-heading text-3xl font-medium text-foreground sm:text-4xl">
          Payment Confirmed
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your payment has been verified and your order is confirmed.
        </p>

        <dl className="mt-6 space-y-2.5 rounded-md border border-border bg-surface/50 p-4 text-left text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Order Status</dt>
            <dd className="font-medium text-foreground">{data.orderStatus}</dd>
          </div>
          {latestPayment?.transactionId ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Transaction ID</dt>
              <dd className="font-mono text-xs font-medium text-foreground">
                {latestPayment.transactionId}
              </dd>
            </div>
          ) : null}
          {latestPayment?.amount ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Amount Paid</dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {formatBDT(latestPayment.amount)}
              </dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-7">
          <Link href="/products" className={buttonVariants({ variant: 'default', size: 'lg' })}>
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (isPending) {
    const pollingExhausted = statusQuery.pollingExhausted;
    return (
      <div className="mx-auto max-w-lg rounded-md border border-border bg-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface text-foreground">
          {pollingExhausted ? (
            <Clock className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
          )}
        </div>
        <h1 className="mt-5 font-heading text-3xl font-medium text-foreground">
          Payment Verification Pending
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {pollingExhausted
            ? 'Your payment is still being confirmed by the payment gateway. You can refresh status below or check again shortly.'
            : 'Waiting for final confirmation from the payment gateway…'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={statusQuery.isFetching}
            onClick={() => {
              void statusQuery.recheck();
            }}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Check Status Again
          </Button>
          <Link href="/products" className={buttonVariants({ variant: 'default' })}>
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  // FAILED or CANCELLED
  return (
    <div className="mx-auto max-w-lg rounded-md border border-border bg-card p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <XCircle className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-heading text-3xl font-medium text-foreground">
        {isCancelled ? 'Payment Cancelled' : isFailed ? 'Payment Failed' : 'Payment Not Completed'}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {latestPayment?.failureReason ||
          (isCancelled
            ? 'You cancelled the payment at the gateway. Your order is still awaiting payment.'
            : 'The payment could not be completed. You can try paying again below.')}
      </p>

      {retryError ? (
        <p role="alert" className="mt-4 text-xs font-medium text-destructive dark:text-red-300">
          {retryError}
        </p>
      ) : null}

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          disabled={initiatePayment.isPending}
          onClick={() => void handleRetryPayment()}
        >
          {initiatePayment.isPending ? 'Redirecting to SSLCOMMERZ...' : 'Try Payment Again'}
        </Button>
        <Link href="/products" className={buttonVariants({ variant: 'outline' })}>
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
