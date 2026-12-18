import Link from 'next/link';
import type { CategoryNodeDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { cn } from '@/lib/utils';

export interface CategoryFilterProps {
  categories: CategoryNodeDto[];
  activeSlug?: string;
  onSelect?: () => void;
}

function CategoryTreeBranch({
  nodes,
  activeSlug,
  onSelect,
  level = 0,
}: {
  nodes: CategoryNodeDto[];
  activeSlug?: string;
  onSelect?: () => void;
  level?: number;
}) {
  return (
    <ul className={cn('space-y-1', level > 0 && 'mt-1 ml-3 border-l border-border pl-3')}>
      {nodes.map((node) => {
        const isActive = activeSlug === node.slug;
        return (
          <li key={node.id}>
            <Link
              href={node.href}
              onClick={onSelect}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex items-center justify-between rounded-sm px-2 py-1.5 text-sm transition-colors',
                isActive
                  ? 'bg-surface font-medium text-foreground'
                  : 'text-muted-foreground hover:bg-surface/60 hover:text-foreground'
              )}
            >
              <span className="truncate">{node.name}</span>
              {node.productCount > 0 ? (
                <span className="ml-2 text-xs text-muted-foreground">({node.productCount})</span>
              ) : null}
            </Link>
            {node.children.length > 0 ? (
              <CategoryTreeBranch
                nodes={node.children}
                activeSlug={activeSlug}
                onSelect={onSelect}
                level={level + 1}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function CategoryFilter({ categories, activeSlug, onSelect }: CategoryFilterProps) {
  if (categories.length === 0) return null;

  return (
    <nav aria-label={UI_STRINGS.catalog.categoriesHeading} className="space-y-2.5">
      <h3 className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
        {UI_STRINGS.catalog.categoriesHeading}
      </h3>
      <ul className="space-y-1">
        <li>
          <Link
            href="/products"
            onClick={onSelect}
            aria-current={!activeSlug ? 'page' : undefined}
            className={cn(
              'block rounded-sm px-2 py-1.5 text-sm transition-colors',
              !activeSlug
                ? 'bg-surface font-medium text-foreground'
                : 'text-muted-foreground hover:bg-surface/60 hover:text-foreground'
            )}
          >
            {UI_STRINGS.header.allProducts}
          </Link>
        </li>
      </ul>
      <CategoryTreeBranch nodes={categories} activeSlug={activeSlug} onSelect={onSelect} />
    </nav>
  );
}
