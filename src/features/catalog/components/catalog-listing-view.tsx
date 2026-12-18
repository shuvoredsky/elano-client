import Link from 'next/link';
import { ProductGrid } from '@/components/product/product-grid';
import { buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { CategoryNodeDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';
import type { CatalogFilterState, ProductListResult } from '../types';
import { hasActiveFilters, serializeCatalogUrl } from '../url-state';
import { ActiveFilterChips } from './active-filter-chips';
import { CategoryFilter } from './category-filter';
import { LazyPriceFilterForm } from './lazy-price-filter-form';
import { ListingEmptyState } from './listing-empty-state';
import { Pagination } from './pagination';
import { ProductToolbar } from './product-toolbar';

export interface CatalogListingViewProps {
  basePath: string;
  state: CatalogFilterState;
  result: ProductListResult;
  categories: CategoryNodeDto[];
  activeCategorySlug?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  suggestedCategories?: CategoryNodeDto[];
}

export function CatalogListingView({
  basePath,
  state,
  result,
  categories,
  activeCategorySlug,
  emptyTitle,
  emptyDescription,
  suggestedCategories,
}: CatalogListingViewProps) {
  const { items, pagination } = result;
  const isBeyondLastPage =
    pagination.totalItems > 0 && pagination.page > pagination.totalPages;
  const clearFiltersHref = hasActiveFilters(state)
    ? serializeCatalogUrl(basePath, { q: state.q, sort: state.sort, page: 1 })
    : undefined;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:gap-10">
      <aside className="hidden lg:block" aria-label={UI_STRINGS.catalog.filters}>
        <div className="sticky top-24 space-y-6">
          <LazyPriceFilterForm basePath={basePath} state={state} />
          {categories.length > 0 ? (
            <>
              <Separator />
              <CategoryFilter categories={categories} activeSlug={activeCategorySlug} />
            </>
          ) : null}
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        <ProductToolbar
          basePath={basePath}
          state={state}
          pagination={pagination}
          categories={categories}
          activeCategorySlug={activeCategorySlug}
        />

        <ActiveFilterChips basePath={basePath} state={state} />

        {isBeyondLastPage ? (
          <div className="rounded-md border border-border bg-surface/50 px-6 py-12 text-center">
            <h2 className="font-heading text-xl font-medium text-foreground">
              {UI_STRINGS.catalog.pageOutOfRangeTitle}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {UI_STRINGS.catalog.pageOutOfRangeDescription}
            </p>
            <Link
              href={serializeCatalogUrl(basePath, { ...state, page: 1 })}
              className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-5' })}
            >
              {UI_STRINGS.catalog.backToFirstPage}
            </Link>
          </div>
        ) : items.length > 0 ? (
          <>
            <ProductGrid products={items} />
            <Pagination basePath={basePath} state={state} pagination={pagination} />
          </>
        ) : (
          <ListingEmptyState
            title={emptyTitle}
            description={emptyDescription}
            clearHref={clearFiltersHref}
            suggestedCategories={suggestedCategories}
          />
        )}
      </div>
    </div>
  );
}
