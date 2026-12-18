'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { PriceBlock } from '@/components/common/price-block';
import { QueryErrorState } from '@/components/common/query-error-state';
import { SafeImage } from '@/components/common/safe-image';
import { buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { formatBDT } from '@/lib/money';
import { useUiStore } from '@/stores/ui-store';
import { useCart, useRemoveCartItem, useUpdateCartQuantity } from '../hooks';

const MAX_ITEM_QTY = 10;

export function MiniCartDrawer() {
  const open = useUiStore((s) => s.miniCartOpen);
  const setOpen = useUiStore((s) => s.setMiniCartOpen);
  const { data: cart, isLoading, isError, refetch } = useCart();
  const updateQty = useUpdateCartQuantity();
  const removeItem = useRemoveCartItem();

  const items = cart?.items ?? [];
  const totalItems = cart?.totals.totalItems ?? 0;
  const isMutating = updateQty.isPending || removeItem.isPending;

  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex w-full max-w-[400px] flex-col p-0 sm:max-w-[420px]"
      >
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <SheetTitle className="font-heading text-xl font-medium text-foreground">
            {UI_STRINGS.cart.miniCartTitle}
            {totalItems > 0 ? (
              <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">
                ({totalItems})
              </span>
            ) : null}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Review items in your shopping bag, adjust quantities, or proceed to checkout.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {isLoading ? (
            <div className="space-y-4" aria-label="Loading shopping bag">
              {[1, 2].map((n) => (
                <div key={n} className="flex gap-3">
                  <Skeleton className="h-24 w-[72px] shrink-0 rounded-sm" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <QueryErrorState
              message={UI_STRINGS.errors.genericErrorDescription}
              onRetry={() => void refetch()}
            />
          ) : items.length === 0 ? (
            <div className="py-10">
              <EmptyState
                icon={<ShoppingBag className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
                title={UI_STRINGS.cart.emptyTitle}
                description={UI_STRINGS.cart.emptyDescription}
                action={
                  <Link
                    href="/products"
                    onClick={close}
                    className={buttonVariants({ variant: 'default', size: 'sm' })}
                  >
                    {UI_STRINGS.cart.exploreProducts}
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-3.5 py-4 first:pt-0">
                  <div className="relative h-24 w-[72px] shrink-0 overflow-hidden rounded-sm bg-surface">
                    {item.thumbnailUrl ? (
                      <SafeImage
                        src={item.thumbnailUrl}
                        alt={item.name}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                        {item.sku ? (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            SKU: {item.sku}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        disabled={removeItem.isPending}
                        onClick={() => removeItem.mutate({ variantId: item.variantId })}
                        aria-label={`${UI_STRINGS.cart.removeItem}: ${item.name}`}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40"
                      >
                        <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-sm border border-border bg-card">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.name}`}
                          disabled={item.quantity <= 1 || isMutating}
                          onClick={() =>
                            updateQty.mutate({
                              variantId: item.variantId,
                              quantity: Math.max(1, item.quantity - 1),
                              productName: item.name,
                            })
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-foreground hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                        </button>
                        <span
                          aria-live="polite"
                          className="inline-flex h-7 min-w-8 items-center justify-center border-x border-border px-1.5 text-xs font-medium tabular-nums"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.name}`}
                          disabled={item.quantity >= MAX_ITEM_QTY || isMutating}
                          onClick={() =>
                            updateQty.mutate({
                              variantId: item.variantId,
                              quantity: Math.min(MAX_ITEM_QTY, item.quantity + 1),
                              productName: item.name,
                            })
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-foreground hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </div>

                      <PriceBlock price={item.lineTotal} size="sm" />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && cart ? (
          <div className="border-t border-border bg-card px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{UI_STRINGS.cart.subtotal}</span>
              <span className="text-base font-semibold text-foreground tabular-nums">
                {formatBDT(cart.totals.subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {UI_STRINGS.cart.shippingNote}
            </p>
            <Separator className="my-3.5" />
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={close}
                className={buttonVariants({ variant: 'outline', size: 'default' })}
              >
                {UI_STRINGS.cart.viewCart}
              </Link>
              <Link
                href="/checkout"
                onClick={close}
                className={buttonVariants({ variant: 'default', size: 'default' })}
              >
                Checkout
              </Link>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
