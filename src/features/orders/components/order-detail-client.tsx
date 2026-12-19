'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Loader2,
  MapPin,
  Package,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { QueryErrorState } from '@/components/common/query-error-state';
import { SafeImage } from '@/components/common/safe-image';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api/api-error-class';
import { formatDateTime } from '@/lib/date';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { formatBDT, isZeroMoney } from '@/lib/money';
import { useCustomerRealtime } from '@/lib/realtime/use-customer-realtime';
import { downloadOrderInvoiceBlob, reinitiateOrderPayment } from '../api';
import { orderKeys, useCancelOrder, useMyOrder } from '../hooks';
import {
  canCompleteOnlinePayment,
  canCustomerCancelOrder,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../parsers';

export interface OrderDetailClientProps {
  orderId: string;
}

const LazyOrderReturnsSection = dynamic(
  () => import('./order-returns-section').then((m) => m.OrderReturnsSection),
  { ssr: false }
);

export function OrderDetailClient({ orderId }: OrderDetailClientProps) {
  const queryClient = useQueryClient();
  const query = useMyOrder(orderId);
  const cancelOrder = useCancelOrder(orderId);

  // Lazy Socket.IO strictly scoped to /account/orders/[id] (Decision 7)
  // Always refetch truth from server rather than trusting socket event payloads
  useCustomerRealtime({
    onOrderStatus: (event) => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
      if (event.summary) {
        void import('@/lib/notify').then(({ notify }) =>
          notify.info(event.summary!, { id: `diano:rt-order-${event.id}` })
        );
      }
    },
    onPaymentStatus: (event) => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      if (event.summary) {
        void import('@/lib/notify').then(({ notify }) =>
          notify.info(event.summary!, { id: `diano:rt-pay-${event.id}` })
        );
      }
    },
  });

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);

  if (query.isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading order details">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full rounded-md" />
        <Skeleton className="h-52 w-full rounded-md" />
      </div>
    );
  }

  if (query.isError) {
    const err = query.error;
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
      notFound();
    }
    return (
      <QueryErrorState
        message={mapApiErrorToUserMessage(err)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const order = query.data;
  if (!order) {
    notFound();
  }

  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
  const showCancel = canCustomerCancelOrder(order);
  const showCompletePayment = canCompleteOnlinePayment(order);

  const handleConfirmCancel = async () => {
    try {
      await cancelOrder.mutateAsync(cancelReason.trim() || undefined);
      setCancelOpen(false);
      setCancelReason('');
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status === 400
          ? 'This order can no longer be cancelled.'
          : mapApiErrorToUserMessage(err);
      const { notify } = await import('@/lib/notify');
      notify.error(msg, { id: 'diano:order-cancel-err' });
      setCancelOpen(false);
      void query.refetch();
    }
  };

  const handleDownloadInvoice = async () => {
    if (isDownloadingInvoice) return;
    setIsDownloadingInvoice(true);
    try {
      const { blob, filename } = await downloadOrderInvoiceBlob(order.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      const { notify } = await import('@/lib/notify');
      notify.success('Invoice downloaded.', { id: 'diano:order-invoice' });
    } catch (err) {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(err), { id: 'diano:order-invoice-err' });
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  const handleCompletePayment = async () => {
    if (isInitiatingPayment) return;
    setIsInitiatingPayment(true);
    try {
      const { gatewayUrl } = await reinitiateOrderPayment(order.id);
      window.location.assign(gatewayUrl);
    } catch (err) {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(err), { id: 'diano:order-pay-err' });
      setIsInitiatingPayment(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>Back to Orders</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDownloadingInvoice}
            onClick={() => void handleDownloadInvoice()}
          >
            {isDownloadingInvoice ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>Download Invoice</span>
          </Button>

          {showCompletePayment ? (
            <Button
              type="button"
              size="sm"
              disabled={isInitiatingPayment}
              onClick={() => void handleCompletePayment()}
            >
              {isInitiatingPayment ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CreditCard className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>Complete Payment</span>
            </Button>
          ) : null}

          {showCancel ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={cancelOrder.isPending}
              onClick={() => setCancelOpen(true)}
            >
              <XCircle className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Cancel Order</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Header Summary Card */}
      <section className="rounded-md border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-mono text-lg font-semibold text-foreground">
                {order.orderNumber}
              </h2>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Placed on {formatDateTime(order.placedAt)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-muted-foreground">Order Total</p>
            <p className="text-xl font-semibold text-foreground tabular-nums">
              {formatBDT(order.grandTotal)}
            </p>
          </div>
        </div>
      </section>

      {/* Items + Totals */}
      <section className="rounded-md border border-border bg-card p-5 sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 font-heading text-xl font-medium text-foreground">
          <Package className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span>Items ({order.items.length})</span>
        </h3>

        <ul className="divide-y divide-border">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-3.5 first:pt-0">
              <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-surface">
                {item.thumbnailUrl ? (
                  <SafeImage
                    src={item.thumbnailUrl}
                    alt={item.productName}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                    No img
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.sku ? `SKU: ${item.sku} · ` : ''}Qty: {item.quantity} ×{' '}
                  {formatBDT(item.unitPrice)}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                {formatBDT(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>

        <Separator className="my-4" />

        {/* Server-provided Decimal totals only */}
        <dl className="ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-medium text-foreground tabular-nums">{formatBDT(order.subtotal)}</dd>
          </div>
          {!isZeroMoney(order.discountTotal) ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className="font-medium text-success tabular-nums">
                -{formatBDT(order.discountTotal)}
              </dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {isZeroMoney(order.shippingTotal) ? 'Free' : formatBDT(order.shippingTotal)}
            </dd>
          </div>
          {!isZeroMoney(order.taxTotal) ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="font-medium text-foreground tabular-nums">{formatBDT(order.taxTotal)}</dd>
            </div>
          ) : null}
          <Separator className="my-2" />
          <div className="flex items-center justify-between gap-4 text-base font-semibold">
            <dt className="text-foreground">Grand Total</dt>
            <dd className="text-foreground tabular-nums">{formatBDT(order.grandTotal)}</dd>
          </div>
        </dl>
      </section>

      {/* Shipping & Payment Info */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-md border border-border bg-card p-5">
          <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-medium text-foreground">
            <MapPin className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Shipping Address</span>
          </h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">{order.customerSnapshot.name}</p>
            <p>{order.customerSnapshot.phone}</p>
            <p>{order.shippingAddressSnapshot.address}</p>
            <p>
              {order.shippingAddressSnapshot.area}
              {order.shippingAddressSnapshot.district
                ? `, ${order.shippingAddressSnapshot.district}`
                : ''}
            </p>
            {order.shippingMethodName ? (
              <p className="pt-1 text-xs">Method: {order.shippingMethodName}</p>
            ) : null}
          </div>
        </section>

        <section className="rounded-md border border-border bg-card p-5">
          <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-medium text-foreground">
            <CreditCard
              className="h-4 w-4 text-muted-foreground"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>Payment Information</span>
          </h3>
          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Method</dt>
              <dd className="font-medium text-foreground">
                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment (SSLCOMMERZ)'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
              </dd>
            </div>
            {order.payments[0]?.transactionId ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Transaction ID</dt>
                <dd className="font-mono text-xs text-foreground">
                  {order.payments[0].transactionId}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      {/* Status Timeline */}
      {order.statusHistory.length > 0 ? (
        <section className="rounded-md border border-border bg-card p-5 sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 font-heading text-xl font-medium text-foreground">
            <Clock className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Order Timeline</span>
          </h3>
          <ol className="space-y-4 border-l border-border pl-5">
            {order.statusHistory.map((step, idx) => {
              const stepMeta = getOrderStatusMeta(step.toStatus);
              const isLatest = idx === order.statusHistory.length - 1;
              return (
                <li key={step.id} className="relative">
                  <span
                    className={`absolute -left-[25px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border ${
                      isLatest
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground'
                    }`}
                    aria-hidden="true"
                  >
                    <CheckCircle2 className="h-2.5 w-2.5" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">{stepMeta.label}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(step.createdAt)}</p>
                    {step.note ? (
                      <p className="text-xs text-muted-foreground">{step.note}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {/* Customer-Visible Notes */}
      {order.orderNotes.length > 0 ? (
        <section className="rounded-md border border-border bg-card p-5">
          <h3 className="mb-3 font-heading text-lg font-medium text-foreground">Order Updates</h3>
          <ul className="space-y-2.5 text-sm">
            {order.orderNotes.map((n) => (
              <li key={n.id} className="rounded-sm bg-surface/50 p-3">
                <p className="text-foreground">{n.note}</p>
                <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Returns (lazy-loaded only for delivered orders or orders with return history) */}
      <LazyOrderReturnsSection order={order} />

      <div className="pt-2">
        <Link href="/products" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          Continue Shopping
        </Link>
      </div>

      {/* Cancel Order Confirmation Dialog */}
      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this order?"
        description="This action cannot be undone. Your Cash on Delivery order will be cancelled immediately."
        confirmLabel="Yes, Cancel Order"
        cancelLabel="Keep Order"
        destructive
        pending={cancelOrder.isPending}
        onConfirm={() => void handleConfirmCancel()}
      >
        <div className="mt-3 space-y-1.5">
          <label htmlFor="cancel-reason" className="block text-xs font-medium text-foreground">
            Reason for cancellation (optional)
          </label>
          <textarea
            id="cancel-reason"
            rows={3}
            maxLength={500}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Let us know why you're cancelling..."
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
