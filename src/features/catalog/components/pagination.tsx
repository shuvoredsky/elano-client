import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { cn } from '@/lib/utils';
import type { CatalogFilterState, CatalogPagination } from '../types';
import { serializeCatalogUrl } from '../url-state';

export interface PaginationProps {
  basePath: string;
  state: CatalogFilterState;
  pagination: CatalogPagination;
}

type PageSlot = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageSlots(current: number, total: number): PageSlot[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const slots: PageSlot[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) slots.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) {
    slots.push(p);
  }
  if (end < total - 1) slots.push('ellipsis-right');
  slots.push(total);
  return slots;
}

export function Pagination({ basePath, state, pagination }: PaginationProps) {
  if (pagination.totalPages <= 1) return null;

  const current = pagination.page;
  const total = pagination.totalPages;
  const slots = buildPageSlots(current, total);

  const prevHref =
    current > 1 ? serializeCatalogUrl(basePath, { ...state, page: current - 1 }) : null;
  const nextHref =
    current < total ? serializeCatalogUrl(basePath, { ...state, page: current + 1 }) : null;

  return (
    <nav
      aria-label={UI_STRINGS.catalog.paginationLabel}
      className="mt-10 flex items-center justify-center gap-1.5"
    >
      {prevHref ? (
        <Link
          href={prevHref}
          rel="prev"
          className="inline-flex h-9 items-center gap-1 rounded-sm border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden sm:inline">{UI_STRINGS.catalog.previousPage}</span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex h-9 items-center gap-1 rounded-sm border border-border/60 bg-card/50 px-3 text-xs font-medium text-muted-foreground opacity-50"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden sm:inline">{UI_STRINGS.catalog.previousPage}</span>
        </span>
      )}

      <ul className="flex items-center gap-1">
        {slots.map((slot) => {
          if (typeof slot !== 'number') {
            return (
              <li key={slot} aria-hidden="true" className="px-1.5 text-sm text-muted-foreground">
                …
              </li>
            );
          }
          const isCurrent = slot === current;
          const href = serializeCatalogUrl(basePath, { ...state, page: slot });
          return (
            <li key={slot}>
              <Link
                href={href}
                aria-current={isCurrent ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 min-w-9 items-center justify-center rounded-sm border px-2.5 text-xs font-medium transition-colors',
                  isCurrent
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:bg-surface'
                )}
              >
                {slot}
              </Link>
            </li>
          );
        })}
      </ul>

      {nextHref ? (
        <Link
          href={nextHref}
          rel="next"
          className="inline-flex h-9 items-center gap-1 rounded-sm border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface"
        >
          <span className="hidden sm:inline">{UI_STRINGS.catalog.nextPage}</span>
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex h-9 items-center gap-1 rounded-sm border border-border/60 bg-card/50 px-3 text-xs font-medium text-muted-foreground opacity-50"
        >
          <span className="hidden sm:inline">{UI_STRINGS.catalog.nextPage}</span>
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
