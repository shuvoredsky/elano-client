import Link from 'next/link';
import { PackageSearch } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { buttonVariants } from '@/components/ui/button';
import type { CategoryNodeDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface ListingEmptyStateProps {
  title?: string;
  description?: string;
  clearHref?: string;
  suggestedCategories?: CategoryNodeDto[];
}

export function ListingEmptyState({
  title = UI_STRINGS.catalog.noProductsTitle,
  description = UI_STRINGS.catalog.noProductsDescription,
  clearHref,
  suggestedCategories,
}: ListingEmptyStateProps) {
  return (
    <div className="py-6">
      <EmptyState
        icon={<PackageSearch className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
        title={title}
        description={description}
        action={
          clearHref ? (
            <Link href={clearHref} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              {UI_STRINGS.catalog.clearFilters}
            </Link>
          ) : undefined
        }
      />

      {suggestedCategories && suggestedCategories.length > 0 ? (
        <div className="mt-6 text-center">
          <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Browse Categories
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {suggestedCategories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:bg-surface"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
