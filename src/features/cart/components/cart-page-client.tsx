'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { PriceBlock } from '@/components/common/price-block';
import { QueryErrorState } from '@/components/common/query-error-state';
import { SafeImage } from '@/components/common/safe-image';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { formatBDT } from '@/lib/money';
import {
  useCart,
  useClearCart,
  useRemoveCartItem,
  useUpdateCartQuantity,
  useValidateCart,
} from '../hooks';
import type { CartValidationIssueDto } from '../types';

const MAX_ITEM_QTY = 10;

function isBlockingIssue(issue: CartValidationIssueDto): boolean {
  return (
    issue.issue === 'OUT_OF_STOCK' ||
    issue.issue === 'INSUFFICIENT_STOCK' ||
    issue.issue === 'UNAVAILABLE'
  );
}

export function CartPageClient() {
  const router = useRouter();
  const { data: cart, isLoading, isError, refetch } = useCart();
  const updateQty = useUpdateCartQuantity();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();
  const validateCart = useValidateCart();

  const [issues, setIssues] = useState<CartValidationIssueDto[]>([]);
  const validatedCartKeyRef = useRef<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const items = cart?.items ?? [];
  const totalItems = cart?.totals.totalItems ?? 0;
  const cartSignature = items.map((i) => `${i.variantId}:${i.quantity}`).join('|');

  // Run POST /cart/validate once when cart loads with items or after item quantities change
  useEffect(() => {
    if (!cart || items.length === 0) {
      validatedCartKeyRef.current = null;
      return;
    }
    if (validatedCartKeyRef.current === cartSignature) return;
    validatedCartKeyRef.current = cartSignature;

    validateCart.mutate(undefined, {
      onSuccess: (res) => {
        setIssues(res.issues);
      },
    });
  }, [cart, cartSignature, items.length, validateCart]);

  const issuesByVariant = useMemo(() => {
    const map = new Map<string, CartValidationIssueDto[]>();
    for (const issue of issues) {
      const list = map.get(issue.variantId) ?? [];
      list.push(issue);
      map.set(issue.variantId, list);
    }
    return map;
  }, [issues]);

  const blockingIssues = useMemo(
    () => issues.filter((issue) => isBlockingIssue(issue)),
    [issues]
  );

  const isMutating =
    updateQty.isPending || removeItem.isPending || clearCart.isPending || validateCart.isPending;

  const focusFirstProblemItem = (problemVariantId: string) => {
    const row = itemRefs.current[problemVariantId];
    if (!row) return;
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const focusable = row.querySelector<HTMLElement>('button, a');
    focusable?.focus();
  };

  const handleProceedToCheckout = async () => {
    if (!cart || items.length === 0 || isMutating) return;

    try {
      const result = await validateCart.mutateAsync();
      setIssues(result.issues);
      const blockers = result.issues.filter(isBlockingIssue);

      if (blockers.length > 0 && blockers[0]) {
        const { notify } = await import('@/lib/notify');
        notify.error(UI_STRINGS.cart.blockingIssuesToast, { id: 'cart-validation-block' });
        focusFirstProblemItem(blockers[0].variantId);
        return;
      }

      if (result.issues.some((i) => i.issue === 'PRICE_CHANGED')) {
        await refetch();
      }
      router.push('/checkout');
    } catch {
      const { notify } = await import('@/lib/notify');
      notify.error(UI_STRINGS.errors.genericErrorDescription, { id: 'cart-validate-err' });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading cart">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-72 rounded-md" />
          <Skeleton className="h-72 rounded-md" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <QueryErrorState
        message={UI_STRINGS.errors.genericErrorDescription}
        onRetry={() => void refetch()}
      />
    );
  }

  if (!cart || items.length === 0) {
    return (
      <div className="py-10">
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />}
          title={UI_STRINGS.cart.emptyTitle}
          description={UI_STRINGS.cart.emptyDescription}
          action={
            <Link href="/products" className={buttonVariants({ variant: 'default' })}>
              {UI_STRINGS.cart.exploreProducts}
            </Link>
          }
        />
      </div>
    );
  }

  const checkoutDisabled = items.length === 0 || isMutating || blockingIssues.length > 0;

  return (
    <>
      <header className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {UI_STRINGS.cart.title}{' '}
          <span className="font-sans text-base font-normal text-muted-foreground">
            ({totalItems} {totalItems === 1 ? 'Item' : 'Items'})
          </span>
        </h1>
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{UI_STRINGS.cart.continueShopping}</span>
        </Link>
      </header>

      <div className="grid grid-cols-1 gap-8 pb-24 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:pb-0">
        {/* Left: Items Table / List */}
        <div className="space-y-4">
          <div className="overflow-hidden rounded-md border border-border bg-card">
            <div className="hidden grid-cols-[minmax(0,1fr)_110px_130px_110px_36px] items-center gap-4 border-b border-border bg-surface/60 px-5 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:grid">
              <span>Product</span>
              <span className="text-right">Price</span>
              <span className="text-center">Quantity</span>
              <span className="text-right">Total</span>
              <span className="sr-only">Actions</span>
            </div>

            <ul className="divide-y divide-border">
              {items.map((item) => {
                const itemIssues = issuesByVariant.get(item.variantId) ?? [];
                const hasBlocker = itemIssues.some(isBlockingIssue);
                return (
                  <li
                    key={item.variantId}
                    ref={(el) => {
                      itemRefs.current[item.variantId] = el;
                    }}
                    className={
                      hasBlocker
                        ? 'bg-destructive/5 px-4 py-5 sm:px-5'
                        : 'px-4 py-5 sm:px-5'
                    }
                  >
                    <div className="grid grid-cols-[72px_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[minmax(0,1fr)_110px_130px_110px_36px] sm:items-center">
                      {/* Product cell */}
                      <div className="contents sm:flex sm:items-center sm:gap-4">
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
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-foreground">{item.name}</p>
                            <button
                              type="button"
                              disabled={removeItem.isPending}
                              onClick={() => removeItem.mutate({ variantId: item.variantId })}
                              aria-label={`${UI_STRINGS.cart.removeItem}: ${item.name}`}
                              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-surface hover:text-foreground sm:hidden"
                            >
                              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                            </button>
                          </div>
                          {item.sku ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">SKU: {item.sku}</p>
                          ) : null}

                          {/* Mobile price + stepper row */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 sm:hidden">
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
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-foreground hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                              </button>
                              <span className="inline-flex h-8 min-w-9 items-center justify-center border-x border-border px-2 text-xs font-medium tabular-nums">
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
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-foreground hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                              </button>
                            </div>
                            <PriceBlock price={item.lineTotal} size="sm" />
                          </div>
                        </div>
                      </div>

                      {/* Desktop unit price */}
                      <div className="hidden text-right sm:block">
                        <PriceBlock price={item.price} compareAtPrice={item.compareAtPrice} size="sm" />
                      </div>

                      {/* Desktop stepper */}
                      <div className="hidden justify-center sm:flex">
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
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-foreground hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                          <span
                            aria-live="polite"
                            className="inline-flex h-8 min-w-9 items-center justify-center border-x border-border px-2 text-xs font-medium tabular-nums"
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
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-foreground hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Desktop line total */}
                      <div className="hidden text-right text-sm font-semibold text-foreground tabular-nums sm:block">
                        {formatBDT(item.lineTotal)}
                      </div>

                      {/* Desktop remove */}
                      <div className="hidden justify-end sm:flex">
                        <button
                          type="button"
                          disabled={removeItem.isPending}
                          onClick={() => removeItem.mutate({ variantId: item.variantId })}
                          aria-label={`${UI_STRINGS.cart.removeItem}: ${item.name}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40"
                        >
                          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Inline validation warnings from POST /cart/validate */}
                    {itemIssues.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {itemIssues.map((issue, idx) => (
                          <div
                            key={`${issue.issue}-${idx}`}
                            role="alert"
                            className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                          >
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              <span>
                                {issue.issue === 'INSUFFICIENT_STOCK' &&
                                typeof issue.availableQuantity === 'number'
                                  ? UI_STRINGS.cart.insufficientStockIssue(issue.availableQuantity)
                                  : issue.issue === 'OUT_OF_STOCK'
                                    ? UI_STRINGS.cart.outOfStockIssue
                                    : issue.issue === 'UNAVAILABLE'
                                      ? UI_STRINGS.cart.unavailableIssue
                                      : issue.message || UI_STRINGS.cart.priceChangedIssue}
                              </span>
                            </div>

                            {issue.issue === 'INSUFFICIENT_STOCK' &&
                            typeof issue.availableQuantity === 'number' &&
                            issue.availableQuantity > 0 ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isMutating}
                                onClick={() =>
                                  updateQty.mutate({
                                    variantId: item.variantId,
                                    quantity: issue.availableQuantity!,
                                    productName: item.name,
                                  })
                                }
                                className="h-7 text-xs"
                              >
                                Update to {issue.availableQuantity}
                              </Button>
                            ) : isBlockingIssue(issue) ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isMutating}
                                onClick={() => removeItem.mutate({ variantId: item.variantId })}
                                className="h-7 text-xs"
                              >
                                Remove
                              </Button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={clearCart.isPending}
              onClick={() => clearCart.mutate()}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-destructive disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>
                {clearCart.isPending ? UI_STRINGS.cart.clearingCart : UI_STRINGS.cart.clearCart}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Sticky Order Summary (server values only) */}
        <aside
          aria-label={UI_STRINGS.cart.orderSummary}
          className="rounded-md border border-border bg-card p-6 lg:sticky lg:top-24"
        >
          <h2 className="font-heading text-2xl font-medium text-foreground">
            {UI_STRINGS.cart.orderSummary}
          </h2>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">
                {UI_STRINGS.cart.subtotal} ({totalItems} {totalItems === 1 ? 'item' : 'items'})
              </dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {formatBDT(cart.totals.subtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="text-xs text-muted-foreground">{UI_STRINGS.cart.shippingNote}</dd>
            </div>
          </dl>

          <Separator className="my-5" />

          <Button
            type="button"
            size="lg"
            disabled={checkoutDisabled}
            onClick={() => void handleProceedToCheckout()}
            className="w-full"
          >
            <span>
              {validateCart.isPending
                ? UI_STRINGS.cart.validating
                : UI_STRINGS.cart.proceedToCheckout}
            </span>
            <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Button>

          <div className="mt-4 flex items-start gap-2 rounded-sm border border-border bg-surface/60 px-3 py-2.5 text-xs text-muted-foreground">
            <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.cart.promoNote}</span>
          </div>

          <div className="mt-5 space-y-3 border-t border-border pt-5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span>{UI_STRINGS.home.trustCod}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span>{UI_STRINGS.home.trustSsl}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky checkout bar above MobileBottomNav (56px / bottom-14) */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-muted-foreground">{UI_STRINGS.cart.subtotal}</p>
            <p className="text-sm font-semibold text-foreground tabular-nums">
              {formatBDT(cart.totals.subtotal)}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={checkoutDisabled}
            onClick={() => void handleProceedToCheckout()}
          >
            {validateCart.isPending
              ? UI_STRINGS.cart.validating
              : UI_STRINGS.cart.proceedToCheckout}
          </Button>
        </div>
      </div>
    </>
  );
}
