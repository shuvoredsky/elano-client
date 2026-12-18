import type { ProductDetailDto, ReviewsSummaryDto } from '@/features/catalog/types';
import { getPublicConfig } from '@/lib/config';

export function buildProductJsonLd(
  product: ProductDetailDto,
  reviewsSummary?: ReviewsSummaryDto
) {
  const { NEXT_PUBLIC_SITE_URL } = getPublicConfig();
  const base = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
  const hasActiveVariant = product.variants.some((v) => v.isActive);
  const firstSku = product.variants.find((v) => v.isActive)?.sku || product.variants[0]?.sku;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.metaDescription || product.shortDescription || product.name,
    url: `${base}/products/${encodeURIComponent(product.slug)}`,
    ...(firstSku ? { sku: firstSku } : {}),
    ...(product.images.length > 0 ? { image: product.images.map((img) => img.url) } : {}),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: product.price,
      availability: hasActiveVariant
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: `${base}/products/${encodeURIComponent(product.slug)}`,
    },
    ...(reviewsSummary && reviewsSummary.totalReviews > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: reviewsSummary.averageRating,
            reviewCount: reviewsSummary.totalReviews,
          },
        }
      : {}),
  };
}
