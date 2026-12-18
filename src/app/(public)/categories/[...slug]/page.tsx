import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { SafeImage } from '@/components/common/safe-image';
import { getCategoryTopBanners, getProductList } from '@/features/catalog/api';
import { CatalogListingView } from '@/features/catalog/components/catalog-listing-view';
import {
  parseCatalogSearchParams,
  resolveCategoryTrailBySlugs,
} from '@/features/catalog/search-params';
import { hasActiveFilters, serializeCatalogUrl } from '@/features/catalog/url-state';
import { getCategoryTree } from '@/features/shell/api';
import { UI_STRINGS } from '@/lib/i18n/strings';

interface CategoryPageProps {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const [{ slug }, rawParams, categories] = await Promise.all([
    params,
    searchParams,
    getCategoryTree(),
  ]);
  const resolved = resolveCategoryTrailBySlugs(categories, slug);
  if (!resolved) {
    return { title: UI_STRINGS.errors.notFoundTitle };
  }

  const state = parseCatalogSearchParams(rawParams);
  const canonical = serializeCatalogUrl(resolved.node.href, {
    page: state.page > 1 ? state.page : undefined,
  });
  const shouldNoIndex = Boolean(state.q || hasActiveFilters(state));

  return {
    title: resolved.node.name,
    description: `Browse ${resolved.node.name} products.`,
    alternates: { canonical },
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const [{ slug }, rawParams, categories] = await Promise.all([
    params,
    searchParams,
    getCategoryTree(),
  ]);

  const resolved = resolveCategoryTrailBySlugs(categories, slug);
  if (!resolved) {
    notFound();
  }

  const state = parseCatalogSearchParams(rawParams);
  const [result, topBanners] = await Promise.all([
    getProductList(state, { categoryId: resolved.node.id }),
    getCategoryTopBanners(),
  ]);

  const breadcrumbs: BreadcrumbItem[] = [
    { label: UI_STRINGS.mobileNav.home, href: '/' },
    { label: UI_STRINGS.header.allProducts, href: '/products' },
    ...resolved.trail.map((item, idx) => ({
      label: item.name,
      href: idx === resolved.trail.length - 1 ? undefined : item.href,
    })),
  ];

  const heroBanner = topBanners[0] ?? null;

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <Breadcrumbs items={breadcrumbs} includeJsonLd />

        {heroBanner && (heroBanner.desktopImage || heroBanner.mobileImage) ? (
          <div className="relative mb-8 aspect-[16/5] w-full overflow-hidden rounded-md bg-surface">
            <SafeImage
              src={heroBanner.desktopImage ?? heroBanner.mobileImage}
              alt={heroBanner.altText || heroBanner.title}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10">
              <p className="font-heading text-2xl font-medium text-white sm:text-3xl">
                {heroBanner.title}
              </p>
              {heroBanner.subtitle ? (
                <p className="mt-1 max-w-md text-xs text-white/90 sm:text-sm">
                  {heroBanner.subtitle}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <header className="mb-8 space-y-4">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {resolved.node.name}
          </h1>

          {resolved.children.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2" aria-label="Subcategories">
              {resolved.children.map((child) => (
                <Link
                  key={child.id}
                  href={child.href}
                  className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:bg-surface"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          ) : null}
        </header>

        <CatalogListingView
          basePath={resolved.node.href}
          state={state}
          result={result}
          categories={categories}
          activeCategorySlug={resolved.node.slug}
          suggestedCategories={resolved.children.length > 0 ? resolved.children : categories}
        />
      </Container>
    </section>
  );
}
