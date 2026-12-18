import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { getProductDetailBySlug, getProductReviewsServer } from '@/features/catalog/api';
import { findCategoryTrailById } from '@/features/catalog/search-params';
import { ProductInteractiveShell } from '@/features/product/components/product-interactive-shell';
import { getCategoryTree } from '@/features/shell/api';
import { UI_STRINGS } from '@/lib/i18n/strings';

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
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, categories, reviewsPage] = await Promise.all([
    getProductDetailBySlug(slug),
    getCategoryTree(),
    getProductReviewsServer(slug, 1, 5),
  ]);

  if (!product) {
    notFound();
  }

  const categoryTrail = findCategoryTrailById(categories, product.categoryId);
  const breadcrumbs: BreadcrumbItem[] = [
    { label: UI_STRINGS.mobileNav.home, href: '/' },
    { label: UI_STRINGS.header.allProducts, href: '/products' },
    ...categoryTrail.map((cat) => ({ label: cat.name, href: cat.href })),
    { label: product.name },
  ];

  return (
    <article className="py-8 pb-24 sm:py-12 md:pb-16">
      <Container>
        <Breadcrumbs items={breadcrumbs} includeJsonLd />
        <ProductInteractiveShell product={product} reviewsSummary={reviewsPage.summary} />
      </Container>
    </article>
  );
}
