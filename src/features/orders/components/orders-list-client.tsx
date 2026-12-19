'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Package, ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { QueryErrorState } from '@/components/common/query-error-state';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/date';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { formatBDT } from '@/lib/money';
import { useMyOrders } from '../hooks';
import { getOrderStatusMeta, getPaymentStatusMeta } from '../parsers';

const PAGE_SIZE = 10;

export function OrdersListClient() {
  const [page, setPage] = useState(1);
  const query = useMyOrders(page, PAGE_SIZE);

  if (query.isLoading) {
    return (
      <div className="space-y-4" aria-label="Loading orders">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-28 w-full rounded-md" />
        <Skeleton className="h-28 w-full rounded-md" />
        <Skeleton className="h-28 w-full rounded-md" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <QueryErrorState
        message={mapApiErrorToUserMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const orders = query.data?.items ?? [];
  const meta = query.data?.meta;

  if (orders.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card p-6 sm:p-10">
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />}
          title="No orders yet"
          description="When you place an order, you can track its progress and download invoices here."
          action={
            <Link href="/products" className={buttonVariants({ variant: 'default' })}>
              Explore Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-heading text-2xl font-medium text-foreground">Order History</h2>
          <p className="text-sm text-muted-foreground">
            {meta ? `${meta.totalItems} ${meta.totalItems === 1 ? 'order' : 'orders'} total` : null}
          </p>
        </div>
      </div>

      <ul className="space-y-4">
        {orders.map((order) => {
          const statusMeta = getOrderStatusMeta(order.status);
          const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
          const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);

          return (
            <li
              key={order.id}
              className="rounded-md border border-border bg-card p-5 transition-colors hover:border-foreground/30"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="font-mono text-sm font-semibold text-foreground underline-offset-4 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Placed on {formatDate(order.placedAt)} · {totalUnits}{' '}
                    {totalUnits === 1 ? 'item' : 'items'} ·{' '}
                    {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'SSLCOMMERZ'}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="text-base font-semibold text-foreground tabular-nums">
                      {formatBDT(order.grandTotal)}
                    </p>
                  </div>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {meta && meta.totalPages > 1 ? (
        <nav
          aria-label="Orders pagination"
          className="flex items-center justify-between border-t border-border pt-4"
        >
          <p className="text-xs text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!meta.hasPrevPage || query.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!meta.hasNextPage || query.isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
