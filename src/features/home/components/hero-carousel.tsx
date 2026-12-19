'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import type { HomeBannerDto } from '@/features/home/types';
import { HeroSlide } from './hero-slide';

export interface HeroCarouselProps {
  banners: HomeBannerDto[];
}

const LazyHeroCarouselEmbla = dynamic(
  () => import('./hero-carousel-embla').then((m) => m.HeroCarouselEmbla),
  { ssr: false }
);

/**
 * Renders slide 1 on SSR/first paint (LCP priority image, 0 CLS) and hydrates
 * Embla Carousel asynchronously after idle so embla-carousel-react is excluded
 * from the initial Home JS bundle.
 */
export function HeroCarousel({ banners }: HeroCarouselProps) {
  const [interactive, setInteractive] = useState(false);
  const first = banners[0];

  useEffect(() => {
    if (banners.length <= 1) return;
    const id = window.setTimeout(() => setInteractive(true), 250);
    return () => window.clearTimeout(id);
  }, [banners.length]);

  if (!first) return null;

  if (!interactive || banners.length <= 1) {
    return <HeroSlide banner={first} isFirst />;
  }

  return <LazyHeroCarouselEmbla banners={banners} />;
}
