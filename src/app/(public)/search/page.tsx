import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { z } from 'zod';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getProductList } from '@/features/catalog/api';
import { CatalogListingView } from '@/features/catalog/components/catalog-listing-view';
import { ListingEmptyState } from '@/features/catalog/components/listing-empty-state';
import { parseCatalogSearchParams } from '@/features/catalog/search-params';
import { getCategoryTree } from '@/features/shell/api';
import { UI_STRINGS } from '@/lib/i18n/strings';

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const searchQuerySchema = z.string().trim().min(2).max(100);

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const rawParams = await searchParams;
  const state = parseCatalogSearchParams(rawParams);
  const validQuery = state.q && searchQuerySchema.safeParse(state.q).success ? state.q : null;

  return {
    title: validQuery ? `Search: ${validQuery}` : 'Search',
    description: validQuery
      ? `Search results for ${validQuery}.`
      : 'Search our product catalog.',
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const rawParams = await searchParams;
  const state = parseCatalogSearchParams(rawParams);
  const queryCheck = searchQuerySchema.safeParse(state.q ?? '');
  const validQuery = queryCheck.success ? queryCheck.data : null;

  const categories = await getCategoryTree();
  const result = validQuery
    ? await getProductList({ ...state, q: validQuery })
    : null;

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <Breadcrumbs
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: 'Search' },
          ]}
        />

        <header className="mb-8 space-y-4">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {validQuery ? (
              <>
                Search results for{' '}
                <span className="italic">&ldquo;{validQuery}&rdquo;</span>
              </>
            ) : (
              'Search Products'
            )}
          </h1>

          <form
            action="/search"
            method="GET"
            role="search"
            aria-label={UI_STRINGS.accessibility.searchLabel}
            className="flex max-w-lg items-center gap-2"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <Input
                type="search"
                name="q"
                defaultValue={state.q ?? ''}
                placeholder={UI_STRINGS.header.searchPlaceholder}
                minLength={2}
                maxLength={100}
                className="pl-9"
                aria-label={UI_STRINGS.accessibility.searchLabel}
              />
            </div>
            <Button type="submit">{UI_STRINGS.header.searchSubmit}</Button>
          </form>
        </header>

        {!validQuery ? (
          <ListingEmptyState
            title={
              state.q && state.q.length > 0
                ? 'Please enter at least 2 characters'
                : 'What are you looking for?'
            }
            description="Enter a product name, style, or keyword above to search the catalog."
            suggestedCategories={categories}
          />
        ) : result ? (
          <CatalogListingView
            basePath="/search"
            state={{ ...state, q: validQuery }}
            result={result}
            categories={categories}
            emptyTitle={`No results found for "${validQuery}"`}
            emptyDescription="Try a different keyword, check your spelling, or browse one of our categories below."
            suggestedCategories={categories}
          />
        ) : null}
      </Container>
    </section>
  );
}
