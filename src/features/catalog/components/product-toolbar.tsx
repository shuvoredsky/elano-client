'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CategoryNodeDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';
import {
  CATALOG_SORT_OPTIONS,
  SORT_OPTION_LABELS,
  hasActiveFilters,
  serializeCatalogUrl,
} from '../url-state';
import type { CatalogFilterState, CatalogPagination, CatalogSortOption } from '../types';

const LazyMobileFilterSheet = dynamic(
  () => import('./mobile-filter-sheet').then((m) => m.MobileFilterSheet),
  { ssr: false }
);

export interface ProductToolbarProps {
  basePath: string;
  state: CatalogFilterState;
  pagination: CatalogPagination;
  categories: CategoryNodeDto[];
  activeCategorySlug?: string;
}

export function ProductToolbar({
  basePath,
  state,
  pagination,
  categories,
  activeCategorySlug,
}: ProductToolbarProps) {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMounted, setSheetMounted] = useState(false);

  const from =
    pagination.totalItems === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.totalItems);

  const handleSortChange = (nextSort: string) => {
    const valid = CATALOG_SORT_OPTIONS.find((opt) => opt === nextSort) as
      | CatalogSortOption
      | undefined;
    if (!valid) return;
    router.push(serializeCatalogUrl(basePath, { ...state, sort: valid, page: 1 }));
  };

  const openMobileFilters = () => {
    setSheetMounted(true);
    setSheetOpen(true);
  };

  const activeFilters = hasActiveFilters(state);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openMobileFilters}
          className="lg:hidden"
        >
          <SlidersHorizontal className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{UI_STRINGS.catalog.filters}</span>
          {activeFilters ? (
            <span className="ml-1.5 h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          ) : null}
        </Button>

        <p className="text-sm text-muted-foreground">
          {pagination.totalItems > 0
            ? UI_STRINGS.catalog.showingResults(from, to, pagination.totalItems)
            : '0 items'}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="catalog-sort" className="text-xs font-medium text-muted-foreground">
          {UI_STRINGS.catalog.sortBy}
        </label>
        <select
          id="catalog-sort"
          value={state.sort}
          onChange={(e) => handleSortChange(e.target.value)}
          className="h-9 rounded-sm border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-none"
        >
          {CATALOG_SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SORT_OPTION_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      {sheetMounted ? (
        <LazyMobileFilterSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          basePath={basePath}
          state={state}
          categories={categories}
          activeCategorySlug={activeCategorySlug}
        />
      ) : null}
    </div>
  );
}
