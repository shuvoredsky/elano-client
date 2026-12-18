'use client';

import Link from 'next/link';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { PriceBlock } from '@/components/common/price-block';
import { QueryErrorState } from '@/components/common/query-error-state';
import { SafeImage } from '@/components/common/safe-image';
import { ProductGridSkeleton } from '@/components/product/product-grid';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useAuthStore } from '@/stores/auth-store';
import {
  useMoveWishlistToCart,
  useRemoveFromWishlist,
  useWishlist,
} from '../hooks';

export function WishlistPageClient() {
  const authStatus = useAuthStore((s) => s.status);
  const { data: wishlist, isLoading, isError, refetch } = useWishlist();
  const removeItem = useRemoveFromWishlist();
  const moveToCart = useMoveWishlistToCart();

  if (authStatus !== 'authenticated') {
    return (
      <div className="py-10">
        <EmptyState
          icon={<Heart className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />}
          title={UI_STRINGS.wishlist.guestTitle}
          description={UI_STRINGS.wishlist.guestDescription}
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login?returnTo=%2Fwishlist"
                className={buttonVariants({ variant: 'default' })}
              >
                {UI_STRINGS.header.signIn}
              </Link>
              <Link href="/products" className={buttonVariants({ variant: 'outline' })}>
                {UI_STRINGS.cart.exploreProducts}
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading wishlist">
        <ProductGridSkeleton count={4} />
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

  const items = wishlist?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="py-10">
        <EmptyState
          icon={<Heart className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />}
          title={UI_STRINGS.wishlist.emptyTitle}
          description={UI_STRINGS.wishlist.emptyDescription}
          action={
            <Link href="/products" className={buttonVariants({ variant: 'default' })}>
              {UI_STRINGS.cart.exploreProducts}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {items.length} {items.length === 1 ? 'Item' : 'Items'} saved
      </p>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
        {items.map((item) => {
          const keyId = item.variantId ?? item.productId;
          const movingThis =
            moveToCart.isPending && moveToCart.variables === item.variantId;
          const removingThis =
            removeItem.isPending && removeItem.variables === keyId;

          return (
            <li key={item.id} className="group flex flex-col">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md bg-surface">
                {item.thumbnailUrl ? (
                  <SafeImage
                    src={item.thumbnailUrl}
                    alt={item.productName}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                    No image
                  </div>
                )}

                <button
                  type="button"
                  disabled={removingThis || movingThis}
                  onClick={() => removeItem.mutate(keyId)}
                  aria-label={`Remove ${item.productName} from wishlist`}
                  className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background disabled:opacity-50"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>

                {!item.isAvailable ? (
                  <div className="absolute bottom-2.5 left-2.5">
                    <Badge variant="secondary">{UI_STRINGS.wishlist.unavailable}</Badge>
                  </div>
                ) : null}
              </div>

              <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="line-clamp-2 text-sm font-medium text-foreground">
                    {item.productName}
                  </h2>
                  {item.variantName ? (
                    <p className="text-xs text-muted-foreground">{item.variantName}</p>
                  ) : null}
                  {item.price ? (
                    <PriceBlock
                      price={item.price}
                      compareAtPrice={item.compareAtPrice}
                      size="sm"
                    />
                  ) : null}
                </div>

                <Button
                  type="button"
                  size="sm"
                  disabled={!item.isAvailable || !item.variantId || movingThis || removingThis}
                  onClick={() => {
                    if (item.variantId) {
                      moveToCart.mutate(item.variantId);
                    }
                  }}
                  className="w-full"
                >
                  <ShoppingBag className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {movingThis
                      ? UI_STRINGS.wishlist.movingToCart
                      : UI_STRINGS.wishlist.moveToCart}
                  </span>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
