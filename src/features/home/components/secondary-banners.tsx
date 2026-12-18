import Link from 'next/link';
import type { HomeBannerDto } from '@/features/home/types';
import { Container } from '@/components/common/container';
import { SafeImage } from '@/components/common/safe-image';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { safeHref } from '@/lib/security/url';

export interface SecondaryBannersProps {
  banners: HomeBannerDto[];
}

export function SecondaryBanners({ banners }: SecondaryBannersProps) {
  if (banners.length === 0) return null;

  return (
    <section aria-label="Featured promotions" className="py-10 sm:py-14">
      <Container>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {banners.slice(0, 2).map((banner) => {
            const img = banner.desktopImage || banner.mobileImage;
            const href = banner.linkUrl ? safeHref(banner.linkUrl, '/products') : '/products';

            return (
              <Link
                key={banner.id}
                href={href}
                className="group relative flex min-h-[260px] items-end overflow-hidden rounded-lg border border-border bg-surface p-6 sm:min-h-[320px] sm:p-8"
              >
                {img ? (
                  <SafeImage
                    src={img}
                    alt={banner.altText}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    fallbackText=""
                  />
                ) : null}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/45 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative z-10 max-w-sm space-y-2">
                  {banner.title ? (
                    <h2 className="font-serif text-2xl font-medium text-foreground sm:text-3xl">
                      {banner.title}
                    </h2>
                  ) : null}
                  {banner.subtitle ? (
                    <p className="text-sm text-foreground/85">{banner.subtitle}</p>
                  ) : null}
                  <span className="inline-block pt-1 text-xs font-semibold tracking-[0.14em] text-foreground uppercase underline underline-offset-4">
                    {banner.ctaText || UI_STRINGS.home.fallbackHeroCta} →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
