import type { Metadata } from 'next';
import { ShieldCheck, Truck } from 'lucide-react';
import { Suspense } from 'react';
import { Container } from '@/components/common/container';
import { ProductGridSkeleton } from '@/components/product/product-grid';
import { getHomeBanners } from '@/features/home/api';
import { CategoryStrip } from '@/features/home/components/category-strip';
import {
  FeaturedProductsSection,
  NewArrivalsSection,
} from '@/features/home/components/featured-and-new';
import { FlashSaleSection } from '@/features/home/components/flash-sale-section';
import { HeroSection } from '@/features/home/components/hero-section';
import { MerchandisingSections } from '@/features/home/components/merchandising-sections';
import { SecondaryBanners } from '@/features/home/components/secondary-banners';
import { getCategoryTree, getSiteConfig } from '@/features/shell/api';
import { getPublicConfig } from '@/lib/config';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { serializeJsonLd } from '@/lib/seo/json-ld';

export const revalidate = 120;

export async function generateMetadata(): Promise<Metadata> {
  const [siteConfig, heroBanners] = await Promise.all([
    getSiteConfig(),
    getHomeBanners('HOME_HERO'),
  ]);
  const title = siteConfig.tagline
    ? `${siteConfig.storeName} — ${siteConfig.tagline}`
    : siteConfig.storeName;
  const description =
    siteConfig.seoDefaults.description ||
    siteConfig.tagline ||
    'Curated modern fashion and lifestyle essentials in Bangladesh.';

  const firstHttpsImage = [heroBanners[0]?.desktopImage, siteConfig.logo].find(
    (u) => typeof u === 'string' && u.startsWith('https://')
  );

  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: {
      title,
      description,
      type: 'website',
      ...(firstHttpsImage ? { images: [{ url: firstHttpsImage }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(firstHttpsImage ? { images: [firstHttpsImage] } : {}),
    },
  };
}

function SectionSkeletonBand() {
  return (
    <Container className="py-12">
      <ProductGridSkeleton count={4} />
    </Container>
  );
}

export default async function HomePage() {
  const [siteConfig, categories, heroBanners, secondaryBanners] = await Promise.all([
    getSiteConfig(),
    getCategoryTree(),
    getHomeBanners('HOME_HERO'),
    getHomeBanners('HOME_SECONDARY'),
  ]);

  const { NEXT_PUBLIC_SITE_URL } = getPublicConfig();
  const siteUrl = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
  const socialUrls = Object.values(siteConfig.socialLinks);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: siteConfig.storeName,
        url: siteUrl,
        ...(siteConfig.logo?.startsWith('https://') ? { logo: siteConfig.logo } : {}),
        ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
      },
      {
        '@type': 'WebSite',
        name: siteConfig.storeName,
        url: siteUrl,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      {/* 1. Above-the-fold Hero (LCP priority) */}
      <HeroSection banners={heroBanners} siteConfig={siteConfig} />

      {/* 2. Top-level Circular Category Strip */}
      <CategoryStrip categories={categories} />

      {/* 3. Active Flash Sale (streams independently; hidden if none active) */}
      <Suspense fallback={<SectionSkeletonBand />}>
        <FlashSaleSection />
      </Suspense>

      {/* 4. New Arrivals */}
      <Suspense fallback={<SectionSkeletonBand />}>
        <NewArrivalsSection />
      </Suspense>

      {/* 5. Secondary Editorial Banners */}
      <SecondaryBanners banners={secondaryBanners} />

      {/* 6. Dynamic Admin Merchandising Sections */}
      <Suspense fallback={<SectionSkeletonBand />}>
        <MerchandisingSections />
      </Suspense>

      {/* 7. Featured Pieces */}
      <Suspense fallback={<SectionSkeletonBand />}>
        <FeaturedProductsSection />
      </Suspense>

      {/* 8. Factual Bangladesh Payment & Delivery Trust Strip */}
      <section aria-label="Store assurances" className="border-t border-border bg-surface py-8">
        <Container>
          <div className="grid grid-cols-1 gap-6 text-center sm:grid-cols-2">
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center sm:text-left">
              <Truck className="h-5 w-5 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">{UI_STRINGS.home.trustCod}</span>
            </div>
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center sm:text-left">
              <ShieldCheck className="h-5 w-5 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">{UI_STRINGS.home.trustSsl}</span>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
