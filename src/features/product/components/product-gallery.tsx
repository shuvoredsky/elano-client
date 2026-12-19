'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SafeImage } from '@/components/common/safe-image';
import type { ProductImageDto } from '@/features/catalog/types';
import { cn } from '@/lib/utils';

export interface ProductGalleryProps {
  images: ProductImageDto[];
  productName: string;
  selectedVariantId: string | null;
}

export function ProductGallery({
  images,
  productName,
  selectedVariantId,
}: ProductGalleryProps) {
  const [selection, setSelection] = useState<{
    variantId: string | null;
    index: number;
  }>({ variantId: selectedVariantId, index: 0 });

  const variantImageIndex =
    selectedVariantId && images.length > 1
      ? images.findIndex((img) => img.variantId === selectedVariantId)
      : -1;

  const activeIndex =
    selection.variantId === selectedVariantId
      ? selection.index
      : variantImageIndex >= 0
        ? variantImageIndex
        : 0;

  const setActiveIndex = (next: number | ((prev: number) => number)) => {
    const resolved = typeof next === 'function' ? next(activeIndex) : next;
    setSelection({ variantId: selectedVariantId, index: resolved });
  };

  if (images.length === 0) {
    return (
      <div className="flex aspect-[3/4] w-full items-center justify-center rounded-md border border-border bg-surface text-sm text-muted-foreground lg:aspect-auto lg:h-[var(--pdp-gallery-max-h)]">
        No image available
      </div>
    );
  }

  if (images.length === 1) {
    const only = images[0]!;
    return (
      <div
        data-pdp-gallery-stage
        className="relative aspect-[3/4] w-full overflow-hidden rounded-md bg-surface lg:aspect-auto lg:h-[var(--pdp-gallery-max-h)]"
      >
        <SafeImage
          src={only.url}
          alt={only.altText || productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 52vw"
          className="object-contain object-center"
        />
      </div>
    );
  }

  const activeImage = images[activeIndex] ?? images[0]!;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % images.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  return (
    <div
      className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4 lg:h-[var(--pdp-gallery-max-h)] lg:items-stretch"
      onKeyDown={handleKeyDown}
    >
      <div
        role="tablist"
        aria-label="Product thumbnails"
        className="flex gap-2 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-x-visible sm:pb-0 lg:h-full lg:overflow-y-auto"
      >
        {images.map((img, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={`View image ${idx + 1} of ${images.length}`}
              onClick={() => setActiveIndex(idx)}
              className={cn(
                'relative aspect-[3/4] w-16 shrink-0 cursor-pointer overflow-hidden rounded-sm border bg-surface transition-colors sm:w-full',
                isSelected ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-foreground/50'
              )}
            >
              <SafeImage
                src={img.thumbnailUrl ?? img.url}
                alt={img.altText}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          );
        })}
      </div>

      <div
        data-pdp-gallery-stage
        className="relative min-w-0 flex-1 overflow-hidden rounded-md bg-surface lg:flex lg:h-full lg:items-center lg:justify-center"
      >
        <div className="relative aspect-[3/4] w-full lg:aspect-auto lg:h-full lg:w-full">
          <SafeImage
            src={activeImage.url}
            alt={activeImage.altText || productName}
            fill
            priority={activeIndex === 0}
            sizes="(max-width: 1024px) 100vw, 52vw"
            className="object-contain object-center"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveIndex((prev) => (prev - 1 + images.length) % images.length)}
          aria-label="Previous image"
          className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
          aria-label="Next image"
          className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
