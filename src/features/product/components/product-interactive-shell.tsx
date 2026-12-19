'use client';

import { useState } from 'react';
import type { ProductDetailDto, ReviewsSummaryDto } from '@/features/catalog/types';
import { ProductGallery } from './product-gallery';
import { PurchasePanel } from './purchase-panel';

export interface ProductInteractiveShellProps {
  product: ProductDetailDto;
  reviewsSummary?: ReviewsSummaryDto;
}

export function ProductInteractiveShell({
  product,
  reviewsSummary,
}: ProductInteractiveShellProps) {
  const defaultVariantId = (() => {
    const active = product.variants.filter((v) => v.isActive);
    return active.length === 1 ? (active[0]?.id ?? null) : null;
  })();

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(defaultVariantId);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
      <div className="lg:sticky lg:top-[calc(var(--header-height)+1.25rem)]">
        <ProductGallery
          images={product.images}
          productName={product.name}
          selectedVariantId={selectedVariantId}
        />
      </div>
      <PurchasePanel
        product={product}
        reviewsSummary={reviewsSummary}
        selectedVariantId={selectedVariantId}
        onVariantChange={setSelectedVariantId}
      />
    </div>
  );
}
