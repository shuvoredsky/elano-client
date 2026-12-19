import Link from 'next/link';
import type { ProductCardDto } from '@/features/home/types';
import { PriceBlock } from '@/components/common/price-block';
import { RatingStars } from '@/components/common/rating-stars';
import { SafeImage } from '@/components/common/safe-image';
import { Badge } from '@/components/ui/badge';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { QuickAddButton } from './quick-add-button';
import { WishlistHeartButton } from './wishlist-heart-button';

export interface ProductCardProps {
  product: ProductCardDto;
  priorityImage?: boolean;
}

export function ProductCard({ product, priorityImage = false }: ProductCardProps) {
  const href = `/products/${encodeURIComponent(product.slug)}`;

  return (
    <article
      data-product-card
      className="product-card-interactive group flex flex-col rounded-lg p-2"
    >
      <div className="product-card-media relative aspect-[3/4] w-full overflow-hidden rounded-md bg-surface">
        <Link href={href} className="block h-full w-full">
          <SafeImage
            src={product.imageUrl}
            alt={product.imageAlt}
            fill
            priority={priorityImage}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="product-card-media-img object-cover"
            fallbackText={product.name.slice(0, 2)}
          />
        </Link>

        {/* Top-left real status badges */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
          {product.isOutOfStock ? (
            <Badge variant="destructive" className="text-[11px]">
              {UI_STRINGS.common.outOfStock}
            </Badge>
          ) : product.isFlashSale ? (
            <Badge className="text-[11px]">{UI_STRINGS.home.flashSaleHeading}</Badge>
          ) : null}
        </div>

        {/* Top-right wishlist heart (only when real variantId is present in payload) */}
        {product.defaultVariantId ? (
          <div className="absolute top-2.5 right-2.5 z-10">
            <WishlistHeartButton variantId={product.defaultVariantId} productHref={href} />
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-1.5">
        <Link
          href={href}
          className="line-clamp-2 text-sm font-medium text-foreground transition-colors hover:underline"
        >
          {product.name}
        </Link>

        {product.rating !== null ? (
          <RatingStars
            rating={product.rating}
            reviewCount={product.reviewCount ?? undefined}
            size="sm"
          />
        ) : null}

        <PriceBlock
          price={product.price}
          compareAtPrice={product.compareAtPrice}
          discountLabel={product.discountLabel}
          size="sm"
        />

        <div className="mt-auto pt-2">
          {!product.isOutOfStock && product.singleVariantId ? (
            <QuickAddButton variantId={product.singleVariantId} productName={product.name} />
          ) : (
            <Link
              href={href}
              className="inline-flex h-9 w-full items-center justify-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface"
            >
              {UI_STRINGS.home.viewOptions}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
