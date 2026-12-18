'use client';

import { useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SafeImage } from '@/components/common/safe-image';
import type { ProductImageDto } from '@/features/catalog/types';

export interface GalleryCarouselProps {
  images: ProductImageDto[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
}

export function GalleryCarousel({
  images,
  activeIndex,
  onIndexChange,
}: GalleryCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, startIndex: activeIndex });

  useEffect(() => {
    if (!emblaApi) return;
    if (emblaApi.selectedScrollSnap() !== activeIndex) {
      emblaApi.scrollTo(activeIndex);
    }
  }, [emblaApi, activeIndex]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      onIndexChange(emblaApi.selectedScrollSnap());
    };
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onIndexChange]);

  return (
    <div className="relative overflow-hidden rounded-md bg-surface">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {images.map((img, idx) => (
            <div key={img.id} className="relative aspect-[3/4] min-w-0 flex-[0_0_100%]">
              <SafeImage
                src={img.url}
                alt={img.altText}
                fill
                priority={idx === 0}
                sizes="(max-width: 1024px) 100vw, 52vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => emblaApi?.scrollPrev()}
        aria-label="Previous image"
        className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => emblaApi?.scrollNext()}
        aria-label="Next image"
        className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card"
      >
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  );
}
