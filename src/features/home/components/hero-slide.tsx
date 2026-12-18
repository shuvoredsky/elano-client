import Link from 'next/link';
import type { HomeBannerDto } from '@/features/home/types';
import { Container } from '@/components/common/container';
import { SafeImage } from '@/components/common/safe-image';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { safeHref } from '@/lib/security/url';

export interface HeroSlideProps {
  banner: HomeBannerDto;
  isFirst: boolean;
}

export function HeroSlide({ banner, isFirst }: HeroSlideProps) {
  const imageSrc = banner.desktopImage || banner.mobileImage;
  const ctaHref = banner.linkUrl ? safeHref(banner.linkUrl, '/products') : '/products';

  return (
    <div className="relative min-h-[380px] w-full overflow-hidden bg-surface sm:min-h-[480px] lg:min-h-[560px]">
      {imageSrc ? (
        <SafeImage
          src={imageSrc}
          alt={banner.altText}
          fill
          priority={isFirst}
          fetchPriority={isFirst ? 'high' : undefined}
          sizes="100vw"
          className="object-cover object-center"
          fallbackClassName="bg-surface"
          fallbackText=""
        />
      ) : null}

      {/* Editorial scrim for guaranteed WCAG AA text contrast over any photography */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/60 to-transparent"
        aria-hidden="true"
      />

      <Container className="relative z-10 flex min-h-[380px] items-center py-12 sm:min-h-[480px] lg:min-h-[560px]">
        <div className="max-w-xl space-y-5">
          {banner.title ? (
            <h1 className="font-serif text-4xl leading-[1.1] font-medium tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {banner.title}
            </h1>
          ) : null}
          {banner.subtitle ? (
            <p className="max-w-md text-sm leading-relaxed text-foreground/85 sm:text-base">
              {banner.subtitle}
            </p>
          ) : null}
          <div className="pt-2">
            <Link
              href={ctaHref}
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-7 text-xs font-semibold tracking-[0.14em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
            >
              {banner.ctaText || UI_STRINGS.home.fallbackHeroCta}
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
