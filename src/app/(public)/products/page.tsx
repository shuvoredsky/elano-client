import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { getProductList } from '@/features/catalog/api';
import { CatalogListingView } from '@/features/catalog/components/catalog-listing-view';
import { parseCatalogSearchParams } from '@/features/catalog/search-params';
import { hasActiveFilters, serializeCatalogUrl } from '@/features/catalog/url-state';
import { getCategoryTree, getSiteConfig } from '@/features/shell/api';
import { UI_STRINGS } from '@/lib/i18n/strings';

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const [rawParams, siteConfig] = await Promise.all([searchParams, getSiteConfig()]);
  const state = parseCatalogSearchParams(rawParams);
  const title = state.featured
    ? UI_STRINGS.home.featuredHeading
    : UI_STRINGS.catalog.allProductsTitle;
  const canonical = serializeCatalogUrl('/products', {
    page: state.page > 1 ? state.page : undefined,
  });
  const shouldNoIndex = Boolean(state.q || hasActiveFilters(state));

  return {
    title,
    description: siteConfig.seoDefaults.description || UI_STRINGS.catalog.allProductsSubtitle,
    alternates: { canonical },
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const rawParams = await searchParams;
  const state = parseCatalogSearchParams(rawParams);

  const [result, categories] = await Promise.all([
    getProductList(state),
    getCategoryTree(),
  ]);

  const heading = state.featured
    ? UI_STRINGS.home.featuredHeading
    : UI_STRINGS.catalog.allProductsTitle;

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <Breadcrumbs
          includeJsonLd
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: heading },
          ]}
        />

        <header className="mb-8 space-y-2">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h1>
          <p className="text-sm text-muted-foreground">
            {UI_STRINGS.catalog.allProductsSubtitle}
          </p>
        </header>

        <CatalogListingView
          basePath="/products"
          state={state}
          result={result}
          categories={categories}
          suggestedCategories={categories}
        />
      </Container>
    </section>
  );
}
