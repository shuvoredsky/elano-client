import Link from 'next/link';
import type { HomeBannerDto } from '@/features/home/types';
import { SafeImage } from '@/components/common/safe-image';
import { safeHref } from '@/lib/security/url';

export interface HeroSlideProps {
  banner: HomeBannerDto;
  isFirst: boolean;
}

export function HeroSlide({ banner, isFirst }: HeroSlideProps) {
  const imageSrc = banner.desktopImage || banner.mobileImage;
  const href = banner.linkUrl ? safeHref(banner.linkUrl, '') : '';
  const accessibleLabel = banner.title || banner.altText || 'Featured banner';

  const media = (
    <div className="relative aspect-[16/9] max-h-[600px] min-h-[240px] w-full overflow-hidden bg-surface sm:aspect-[21/9] sm:min-h-[380px] lg:min-h-[520px]">
      {isFirst && banner.title ? <h1 className="sr-only">{banner.title}</h1> : null}
      {imageSrc ? (
        <SafeImage
          src={imageSrc}
          alt={banner.altText || accessibleLabel}
          fill
          priority={isFirst}
          fetchPriority={isFirst ? 'high' : undefined}
          sizes="100vw"
          className="object-cover object-center"
          fallbackClassName="bg-surface"
          fallbackText=""
        />
      ) : null}
    </div>
  );

  if (href) {
    return (
      <Link href={href} aria-label={accessibleLabel} className="block w-full">
        {media}
      </Link>
    );
  }

  return media;
}
