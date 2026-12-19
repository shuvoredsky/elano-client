'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Loader2, ShieldCheck, Tag, Truck, X } from 'lucide-react';
import { SafeImage } from '@/components/common/safe-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { formatBDT, isZeroMoney } from '@/lib/money';
import { classifyCheckoutError } from '../errors';
import { useApplyCoupon, useRemoveCoupon } from '../hooks';
import { couponFormSchema } from '../schemas';
import type { CheckoutSessionDto } from '../types';

export interface CheckoutSummaryProps {
  session: CheckoutSessionDto;
  isRecalculating: boolean;
  appliedCouponCode: string | null;
  onCouponApplied: (code: string, updatedSession: CheckoutSessionDto) => void;
  onCouponRemoved: (updatedSession: CheckoutSessionDto) => void;
}

export function CheckoutSummary({
  session,
  isRecalculating,
  appliedCouponCode,
  onCouponApplied,
  onCouponRemoved,
}: CheckoutSummaryProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  const applyCoupon = useApplyCoupon(session.sessionId);
  const removeCoupon = useRemoveCoupon(session.sessionId);

  const totalUnits = session.items.reduce((sum, item) => sum + item.quantity, 0);
  const hasDiscount = !isZeroMoney(session.totals.discount);
  const hasTax = !isZeroMoney(session.totals.tax);
  const shippingIsZero = isZeroMoney(session.totals.shippingCharge);
  const showFreeShipping = Boolean(session.deliveryMethod) && shippingIsZero;

  const handleApplyCoupon = async () => {
    setCouponError(null);
    const parsed = couponFormSchema.safeParse({ code: couponInput });
    if (!parsed.success) {
      setCouponError(parsed.error.issues[0]?.message || 'Enter a valid coupon code.');
      return;
    }

    try {
      const { result, session: updated } = await applyCoupon.mutateAsync(parsed.data.code);
      setCouponInput('');
      onCouponApplied(result.couponCode, updated);
    } catch (err) {
      const classified = classifyCheckoutError(err);
      setCouponError(classified.message);
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponError(null);
    try {
      const updated = await removeCoupon.mutateAsync();
      onCouponRemoved(updated);
    } catch (err) {
      const classified = classifyCheckoutError(err);
      setCouponError(classified.message);
    }
  };

  const summaryBody = (
    <div className="space-y-5">
      {/* Items */}
      <ul className="divide-y divide-border">
        {session.items.map((item) => (
          <li key={item.variantId} className="flex items-center gap-3 py-3 first:pt-0">
            <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-surface">
              {item.thumbnailUrl ? (
                <SafeImage
                  src={item.thumbnailUrl}
                  alt={item.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[9px] text-muted-foreground">
                  No img
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
              <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
            </div>
            <span className="shrink-0 text-sm font-medium text-foreground tabular-nums">
              {formatBDT(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <Separator />

      {/* Totals (strictly server-provided Decimal strings) */}
      <div className="relative">
        {isRecalculating ? (
          <div
            aria-live="polite"
            className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Updating totals...</span>
          </div>
        ) : null}

        <dl className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {formatBDT(session.totals.subtotal)}
            </dd>
          </div>

          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {showFreeShipping
                ? 'Free'
                : session.deliveryMethod
                  ? formatBDT(session.totals.shippingCharge)
                  : 'Select method'}
            </dd>
          </div>

          {hasDiscount ? (
            <div className="flex items-center justify-between text-foreground">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className="font-medium tabular-nums">−{formatBDT(session.totals.discount)}</dd>
            </div>
          ) : null}

          {hasTax ? (
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {formatBDT(session.totals.tax)}
              </dd>
            </div>
          ) : null}
        </dl>

        <Separator className="my-4" />

        <div className="flex items-baseline justify-between">
          <span className="text-base font-semibold text-foreground">Total</span>
          <span className="font-heading text-2xl font-semibold text-foreground tabular-nums">
            {formatBDT(session.totals.grandTotal)}
          </span>
        </div>
      </div>

      {/* Coupon apply / remove */}
      <div className="space-y-2 pt-1">
        {appliedCouponCode ? (
          <div className="flex items-center justify-between rounded-sm border border-border bg-surface px-3 py-2 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <Tag className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Coupon applied: {appliedCouponCode}</span>
            </div>
            <button
              type="button"
              disabled={removeCoupon.isPending}
              onClick={() => void handleRemoveCoupon()}
              aria-label="Remove coupon"
              className="inline-flex cursor-pointer items-center gap-1 text-muted-foreground hover:text-destructive disabled:opacity-40"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={couponInput}
              onChange={(e) => {
                setCouponInput(e.target.value);
                if (couponError) setCouponError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleApplyCoupon();
                }
              }}
              placeholder="Enter coupon code"
              aria-label="Coupon code"
              aria-invalid={Boolean(couponError) || undefined}
              disabled={applyCoupon.isPending}
              className="h-9 text-sm"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={applyCoupon.isPending || couponInput.trim().length === 0}
              onClick={() => void handleApplyCoupon()}
              className="h-9 shrink-0 px-4"
            >
              {applyCoupon.isPending ? 'Applying...' : 'Apply'}
            </Button>
          </div>
        )}

        {couponError ? (
          <p role="alert" className="text-xs font-medium text-destructive dark:text-red-300">
            {couponError}
          </p>
        ) : null}
      </div>

      {/* Honest trust notes */}
      <div className="space-y-2.5 border-t border-border pt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span>{UI_STRINGS.home.trustCod}</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span>{UI_STRINGS.home.trustSsl}</span>
        </div>
      </div>
    </div>
  );

  return (
    <aside aria-label="Order Summary" className="lg:sticky lg:top-24">
      {/* Mobile collapsible header (server grandTotal always visible) */}
      <div className="rounded-md border border-border bg-card lg:hidden">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left"
        >
          <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <span>
              Order Summary ({totalUnits} {totalUnits === 1 ? 'item' : 'items'})
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${mobileExpanded ? 'rotate-180' : ''}`}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </span>
          <span className="text-base font-semibold text-foreground tabular-nums">
            {formatBDT(session.totals.grandTotal)}
          </span>
        </button>
        {mobileExpanded ? <div className="border-t border-border p-4">{summaryBody}</div> : null}
      </div>

      {/* Desktop sticky card */}
      <div className="hidden rounded-md border border-border bg-card p-6 lg:block">
        <div className="mb-5 flex items-baseline justify-between gap-2">
          <h2 className="font-heading text-2xl font-medium text-foreground">
            Order Summary{' '}
            <span className="font-sans text-sm font-normal text-muted-foreground">
              ({totalUnits} {totalUnits === 1 ? 'Item' : 'Items'})
            </span>
          </h2>
          <Link
            href="/cart"
            className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Edit Cart
          </Link>
        </div>
        {summaryBody}
      </div>
    </aside>
  );
}

