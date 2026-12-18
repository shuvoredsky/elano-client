import Link from 'next/link';
import { X } from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { formatBDT } from '@/lib/money';
import type { CatalogFilterState } from '../types';
import { hasActiveFilters, serializeCatalogUrl } from '../url-state';

export interface ActiveFilterChipsProps {
  basePath: string;
  state: CatalogFilterState;
}

export function ActiveFilterChips({ basePath, state }: ActiveFilterChipsProps) {
  if (!hasActiveFilters(state)) return null;

  const chips: Array<{ label: string; href: string }> = [];

  if (state.minPrice) {
    chips.push({
      label: `Min: ${formatBDT(state.minPrice)}`,
      href: serializeCatalogUrl(basePath, { ...state, minPrice: undefined, page: 1 }),
    });
  }
  if (state.maxPrice) {
    chips.push({
      label: `Max: ${formatBDT(state.maxPrice)}`,
      href: serializeCatalogUrl(basePath, { ...state, maxPrice: undefined, page: 1 }),
    });
  }
  if (state.featured) {
    chips.push({
      label: UI_STRINGS.catalog.featuredOnly,
      href: serializeCatalogUrl(basePath, { ...state, featured: undefined, page: 1 }),
    });
  }

  const clearAllHref = serializeCatalogUrl(basePath, {
    q: state.q,
    sort: state.sort,
    page: 1,
  });

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Remove {chip.label}</span>
        </Link>
      ))}
      <Link
        href={clearAllHref}
        className="px-2 py-1 text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        {UI_STRINGS.catalog.clearAll}
      </Link>
    </div>
  );
}
