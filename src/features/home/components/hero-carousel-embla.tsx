'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { HomeBannerDto } from '@/features/home/types';
import { HeroSlide } from './hero-slide';

export interface HeroCarouselEmblaProps {
  banners: HomeBannerDto[];
}

export function HeroCarouselEmbla({ banners }: HeroCarouselEmblaProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label="Featured campaigns">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {banners.map((banner, idx) => (
            <div key={banner.id} className="min-w-0 flex-[0_0_100%]">
              <HeroSlide banner={banner} isFirst={idx === 0} />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => emblaApi?.scrollPrev()}
        aria-label="Previous slide"
        className="absolute top-1/2 left-4 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/85 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background sm:inline-flex"
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => emblaApi?.scrollNext()}
        aria-label="Next slide"
        className="absolute top-1/2 right-4 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/85 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background sm:inline-flex"
      >
        <ChevronRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </button>

      <div className="absolute inset-x-0 bottom-4 z-20 flex items-center justify-center gap-2">
        {banners.map((banner, idx) => (
          <button
            key={banner.id}
            type="button"
            onClick={() => emblaApi?.scrollTo(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            aria-current={idx === selectedIndex ? 'true' : undefined}
            className={`h-2 cursor-pointer rounded-full transition-all ${
              idx === selectedIndex ? 'w-6 bg-foreground' : 'w-2 bg-foreground/35'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
