import type { CatalogFilterState, CatalogSortOption } from './types';

export { CATALOG_PAGE_SIZE, CATALOG_SORT_OPTIONS } from './types';

export const SORT_OPTION_LABELS: Record<CatalogSortOption, string> = {
  newest: 'Newest',
  popular: 'Most Popular',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  name_asc: 'Name: A to Z',
  name_desc: 'Name: Z to A',
};

/**
 * Serializes catalog filter state into a clean canonical URL (defaults omitted, stable param order).
 * Zero external dependencies so client toolbar/pagination stay lightweight.
 */
export function serializeCatalogUrl(
  basePath: string,
  state: Partial<CatalogFilterState>
): string {
  const params = new URLSearchParams();

  if (state.q && state.q.trim().length > 0) {
    params.set('q', state.q.trim().slice(0, 100));
  }
  if (state.minPrice) {
    params.set('minPrice', state.minPrice);
  }
  if (state.maxPrice) {
    params.set('maxPrice', state.maxPrice);
  }
  if (state.featured) {
    params.set('featured', 'true');
  }
  if (state.sort && state.sort !== 'newest') {
    params.set('sort', state.sort);
  }
  if (state.page && state.page > 1) {
    params.set('page', String(state.page));
  }

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function hasActiveFilters(state: CatalogFilterState): boolean {
  return Boolean(state.minPrice || state.maxPrice || state.featured);
}
