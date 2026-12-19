import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { ProductGridSkeleton } from '@/components/product/product-grid';
import { getProductDetailBySlug, getProductReviewsServer } from '@/features/catalog/api';
import { findCategoryTrailById } from '@/features/catalog/search-params';
import { LazyReviewsSection } from '@/features/product/components/lazy-reviews-section';
import { ProductDetailsSection } from '@/features/product/components/product-details-section';
import { ProductInteractiveShell } from '@/features/product/components/product-interactive-shell';
import { RelatedProductsSection } from '@/features/product/components/related-products-section';
import { buildProductJsonLd } from '@/features/product/json-ld';
import { getCategoryTree, getPublicPagesNav } from '@/features/shell/api';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { serializeJsonLd } from '@/lib/seo/json-ld';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) {
    return { title: UI_STRINGS.errors.notFoundTitle };
  }

  const primaryImage = product.images[0]?.url;

  return {
    title: product.metaTitle || product.name,
    description: product.metaDescription || product.shortDescription || product.name,
    alternates: { canonical: `/products/${encodeURIComponent(product.slug)}` },
    openGraph: {
      title: product.metaTitle || product.name,
      description: product.metaDescription || product.shortDescription || product.name,
      ...(primaryImage ? { images: [{ url: primaryImage, alt: product.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: product.metaTitle || product.name,
      description: product.metaDescription || product.shortDescription || product.name,
      ...(primaryImage ? { images: [primaryImage] } : {}),
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, categories, reviewsPage, publicPages] = await Promise.all([
    getProductDetailBySlug(slug),
    getCategoryTree(),
    getProductReviewsServer(slug, 1, 5),
    getPublicPagesNav(),
  ]);

  if (!product) {
    notFound();
  }

  const categoryTrail = findCategoryTrailById(categories, product.categoryId);
  const lastCategoryHref = categoryTrail[categoryTrail.length - 1]?.href;
  const breadcrumbs: BreadcrumbItem[] = [
    { label: UI_STRINGS.mobileNav.home, href: '/' },
    { label: UI_STRINGS.header.allProducts, href: '/products' },
    ...categoryTrail.map((cat) => ({ label: cat.name, href: cat.href })),
    { label: product.name },
  ];

  return (
    <article className="py-8 pb-24 sm:py-12 md:pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildProductJsonLd(product, reviewsPage.summary)),
        }}
      />
      <Container>
        <Breadcrumbs items={breadcrumbs} includeJsonLd />
        <ProductInteractiveShell product={product} reviewsSummary={reviewsPage.summary} />
        <ProductDetailsSection product={product} publicPages={publicPages} />
        <Suspense
          fallback={
            <div className="mt-14 border-t border-border pt-10">
              <ProductGridSkeleton count={4} />
            </div>
          }
        >
          <RelatedProductsSection slug={product.slug} categoryHref={lastCategoryHref} />
        </Suspense>
        <LazyReviewsSection slug={product.slug} initialData={reviewsPage} />
      </Container>
    </article>
  );
}
