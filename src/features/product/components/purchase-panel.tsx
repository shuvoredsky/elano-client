'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { PriceBlock } from '@/components/common/price-block';
import { RatingStars } from '@/components/common/rating-stars';
import { WishlistHeartButton } from '@/components/product/wishlist-heart-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ProductDetailDto, ProductVariantDto, ReviewsSummaryDto } from '@/features/catalog/types';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { formatBDT } from '@/lib/money';
import { cn } from '@/lib/utils';

export interface PurchasePanelProps {
  product: ProductDetailDto;
  reviewsSummary?: ReviewsSummaryDto;
  selectedVariantId: string | null;
  onVariantChange: (variantId: string | null) => void;
}

interface AttributeGroup {
  key: string;
  values: string[];
}

function extractAttributeGroups(variants: ProductVariantDto[]): AttributeGroup[] {
  const map = new Map<string, Set<string>>();
  for (const v of variants) {
    for (const [key, val] of Object.entries(v.attributes)) {
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)!.add(val);
    }
  }
  return Array.from(map.entries()).map(([key, set]) => ({
    key,
    values: Array.from(set),
  }));
}

export function PurchasePanel({
  product,
  reviewsSummary,
  selectedVariantId,
  onVariantChange,
}: PurchasePanelProps) {
  const router = useRouter();
  const attributeGroups = useMemo(
    () => extractAttributeGroups(product.variants),
    [product.variants]
  );

  // Initialize selected attributes from default active variant if only 1 active variant exists
  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>(() => {
    const active = product.variants.filter((v) => v.isActive);
    if (active.length === 1 && active[0]) {
      return { ...active[0].attributes };
    }
    return {};
  });

  const [quantity, setQuantity] = useState(1);
  const [attrError, setAttrError] = useState<{ key: string; message: string } | null>(null);
  const [pendingAction, setPendingAction] = useState<'cart' | 'buy' | null>(null);
  const groupRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeVariants = useMemo(
    () => product.variants.filter((v) => v.isActive),
    [product.variants]
  );

  const resolvedVariant: ProductVariantDto | null = useMemo(() => {
    if (product.variants.length === 0) return null;
    if (attributeGroups.length === 0) {
      return activeVariants[0] ?? product.variants[0] ?? null;
    }
    if (selectedVariantId) {
      const byId = product.variants.find((v) => v.id === selectedVariantId);
      if (byId) return byId;
    }
    const allSelected = attributeGroups.every((g) => Boolean(selectedAttrs[g.key]));
    if (!allSelected) return null;
    return (
      product.variants.find((v) =>
        attributeGroups.every((g) => v.attributes[g.key] === selectedAttrs[g.key])
      ) ?? null
    );
  }, [product.variants, activeVariants, attributeGroups, selectedAttrs, selectedVariantId]);

  const isValueAvailable = (key: string, value: string): boolean => {
    return activeVariants.some((v) => {
      if (v.attributes[key] !== value) return false;
      return Object.entries(selectedAttrs).every(([k, selectedVal]) => {
        if (k === key || !selectedVal) return true;
        return v.attributes[k] === selectedVal;
      });
    });
  };

  const handleSelectAttribute = (key: string, value: string) => {
    const next = { ...selectedAttrs, [key]: value };
    setSelectedAttrs(next);
    setAttrError(null);

    const exact = product.variants.find(
      (v) => v.isActive && attributeGroups.every((g) => v.attributes[g.key] === next[g.key])
    );
    onVariantChange(exact?.id ?? null);
  };

  const validateSelection = (): ProductVariantDto | null => {
    if (activeVariants.length === 0) return null;

    if (attributeGroups.length > 0) {
      for (const group of attributeGroups) {
        if (!selectedAttrs[group.key]) {
          const msg = `Select a ${group.key.toLowerCase()}`;
          setAttrError({ key: group.key, message: msg });
          const container = groupRefs.current[group.key];
          const firstBtn = container?.querySelector<HTMLButtonElement>('button:not(:disabled)');
          firstBtn?.focus();
          container?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return null;
        }
      }
    }

    if (!resolvedVariant || !resolvedVariant.isActive) {
      setAttrError({
        key: attributeGroups[0]?.key ?? 'variant',
        message: 'This combination is currently unavailable.',
      });
      return null;
    }
    return resolvedVariant;
  };

  const addItemToCart = async (variant: ProductVariantDto): Promise<boolean> => {
    try {
      const res = await fetch('/api/proxy/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ variantId: variant.id, quantity }),
      });
      const { notify } = await import('@/lib/notify');
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        notify.error(body?.message || UI_STRINGS.toasts.addToCartFailed, {
          id: `pdp-cart-${variant.id}`,
        });
        return false;
      }
      window.dispatchEvent(new CustomEvent('diano:cart-updated'));
      notify.success(UI_STRINGS.toasts.addedToCart, { id: `pdp-cart-${variant.id}` });
      return true;
    } catch {
      const { notify } = await import('@/lib/notify');
      notify.error(UI_STRINGS.toasts.addToCartFailed, { id: `pdp-cart-${variant.id}` });
      return false;
    }
  };

  const handleAddToCart = async () => {
    const variant = validateSelection();
    if (!variant || pendingAction) return;
    setPendingAction('cart');
    try {
      await addItemToCart(variant);
    } finally {
      setPendingAction(null);
    }
  };

  const handleBuyNow = async () => {
    const variant = validateSelection();
    if (!variant || pendingAction) return;
    setPendingAction('buy');
    try {
      const ok = await addItemToCart(variant);
      if (ok) {
        router.push('/checkout');
      }
    } finally {
      setPendingAction(null);
    }
  };

  const displayPrice = resolvedVariant?.price ?? product.price;
  const displayCompareAt = resolvedVariant?.compareAtPrice ?? product.compareAtPrice;
  const isOutOfStock = activeVariants.length === 0;
  const wishlistVariantId = resolvedVariant?.id ?? activeVariants[0]?.id ?? null;

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {product.isFeatured ? <Badge variant="secondary">Featured</Badge> : null}
            {product.freeShipping ? <Badge variant="outline">Free Shipping</Badge> : null}
            {isOutOfStock ? <Badge variant="destructive">{UI_STRINGS.common.outOfStock}</Badge> : null}
          </div>

          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {product.name}
          </h1>

          {reviewsSummary && reviewsSummary.totalReviews > 0 ? (
            <a
              href="#reviews"
              className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <RatingStars
                rating={reviewsSummary.averageRating}
                reviewCount={reviewsSummary.totalReviews}
              />
            </a>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <PriceBlock
              price={displayPrice}
              compareAtPrice={displayCompareAt}
              size="lg"
            />
            {product.discountLabel ? (
              <Badge variant="secondary" className="text-xs">
                {product.discountLabel}
              </Badge>
            ) : null}
          </div>

          {resolvedVariant?.sku ? (
            <p className="text-xs text-muted-foreground">SKU: {resolvedVariant.sku}</p>
          ) : null}

          {product.shortDescription ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {product.shortDescription}
            </p>
          ) : null}
        </div>

        {/* Variant Attribute Selectors */}
        {attributeGroups.length > 0 ? (
          <div className="space-y-4 border-t border-border pt-5">
            {attributeGroups.map((group) => {
              const selectedValue = selectedAttrs[group.key];
              const groupHasError = attrError?.key === group.key;
              return (
                <div
                  key={group.key}
                  ref={(el) => {
                    groupRefs.current[group.key] = el;
                  }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium tracking-wide text-foreground uppercase">
                      {group.key}
                      {selectedValue ? (
                        <span className="ml-1.5 font-normal text-muted-foreground normal-case">
                          : {selectedValue}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label={group.key}
                    className="flex flex-wrap gap-2"
                  >
                    {group.values.map((val) => {
                      const isSelected = selectedValue === val;
                      const available = isValueAvailable(group.key, val);
                      return (
                        <button
                          key={val}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          disabled={!available}
                          onClick={() => handleSelectAttribute(group.key, val)}
                          className={cn(
                            'min-h-9 min-w-11 cursor-pointer rounded-sm border px-3.5 py-1.5 text-xs font-medium transition-colors',
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-card text-foreground hover:border-foreground',
                            !available && 'cursor-not-allowed opacity-40 line-through'
                          )}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                  {groupHasError && attrError ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {attrError.message}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : product.variants.length > 1 ? (
          <div className="space-y-2 border-t border-border pt-5">
            <span className="text-xs font-medium tracking-wide text-foreground uppercase">
              Option
            </span>
            <div role="radiogroup" aria-label="Product options" className="flex flex-wrap gap-2">
              {product.variants.map((variant) => {
                const isSelected = resolvedVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={!variant.isActive}
                    onClick={() => onVariantChange(variant.id)}
                    className={cn(
                      'min-h-9 cursor-pointer rounded-sm border px-3.5 py-1.5 text-xs font-medium transition-colors',
                      isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-foreground hover:border-foreground',
                      !variant.isActive && 'cursor-not-allowed opacity-40 line-through'
                    )}
                  >
                    {variant.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Quantity + CTAs */}
        <div className="space-y-4 border-t border-border pt-5">
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium tracking-wide text-foreground uppercase">
              Quantity
            </span>
            <div className="inline-flex items-center rounded-sm border border-border bg-card">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="inline-flex h-9 min-w-10 items-center justify-center border-x border-border px-2 text-sm font-medium"
              >
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= 99}
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              size="lg"
              disabled={isOutOfStock || pendingAction !== null}
              onClick={() => void handleAddToCart()}
              className="flex-1"
            >
              <ShoppingBag className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {pendingAction === 'cart' ? UI_STRINGS.home.adding : UI_STRINGS.home.addToBag}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isOutOfStock || pendingAction !== null}
              onClick={() => void handleBuyNow()}
              className="flex-1"
            >
              {pendingAction === 'buy' ? UI_STRINGS.home.adding : 'Buy Now'}
            </Button>

            {wishlistVariantId ? (
              <WishlistHeartButton
                variantId={wishlistVariantId}
                productHref={`/products/${product.slug}`}
              />
            ) : null}
          </div>
        </div>

        {/* Honest payment / shipping facts */}
        <div className="grid grid-cols-1 gap-3 border-t border-border pt-5 text-xs text-muted-foreground sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>
              {product.freeShipping
                ? 'Free shipping included on this item'
                : UI_STRINGS.home.trustCod}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>{UI_STRINGS.home.trustSsl}</span>
          </div>
        </div>
      </div>

      {/* Sticky mobile Add to Cart bar (above 56px MobileBottomNav) */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">{product.name}</p>
            <p className="text-sm font-semibold text-foreground">{formatBDT(displayPrice)}</p>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={isOutOfStock || pendingAction !== null}
            onClick={() => void handleAddToCart()}
            className="shrink-0"
          >
            {pendingAction === 'cart' ? UI_STRINGS.home.adding : UI_STRINGS.home.addToBag}
          </Button>
        </div>
      </div>
    </>
  );
}
