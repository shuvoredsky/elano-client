import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { HomeBannerDto } from '@/features/home/types';
import type { SiteConfigDto } from '@/features/shell/types';
import { Container } from '@/components/common/container';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { HeroSlide } from './hero-slide';

const HeroCarousel = dynamic(
  () => import('./hero-carousel').then((m) => m.HeroCarousel)
);

export interface HeroSectionProps {
  banners: HomeBannerDto[];
  siteConfig: SiteConfigDto;
}

export function HeroSection({ banners, siteConfig }: HeroSectionProps) {
  if (banners.length === 0) {
    // Decision 1: minimal editorial hero using siteConfig.tagline + CTA to /products (no fake imagery)
    return (
      <section className="border-b border-border bg-surface">
        <Container className="py-16 sm:py-24 lg:py-28">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              {siteConfig.storeName}
            </p>
            <h1 className="font-serif text-4xl leading-[1.1] font-medium tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {siteConfig.tagline || siteConfig.storeName}
            </h1>
            <div className="pt-2">
              <Link
                href="/products"
                className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-7 text-xs font-semibold tracking-[0.14em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
              >
                {UI_STRINGS.home.fallbackHeroCta}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  if (banners.length === 1) {
    return (
      <section className="border-b border-border">
        <HeroSlide banner={banners[0]!} isFirst />
      </section>
    );
  }

  return (
    <section className="border-b border-border">
      <HeroCarousel banners={banners} />
    </section>
  );
}
