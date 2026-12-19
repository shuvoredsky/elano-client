import { z } from 'zod';

// Disable Zod v4 JIT (`new Function`) for strict CSP compliance (zero 'unsafe-eval' violations)
z.config({ jitless: true });
import type { CategoryNodeDto } from '@/features/shell/types';
import { compareMoneyStrings } from '@/lib/money';
import { CATALOG_SORT_OPTIONS, type CatalogFilterState } from './types';

const nonNegativeDecimalSchema = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d{1,2})?$/)
  .transform((v) => v.replace(/^0+(?=\d)/, ''));

const pageParamSchema = z
  .string()
  .trim()
  .regex(/^\d+$/)
  .transform((v) => Number.parseInt(v, 10))
  .refine((n) => Number.isSafeInteger(n) && n >= 1 && n <= 1000);

const sortParamSchema = z.enum(CATALOG_SORT_OPTIONS);

const queryParamSchema = z
  .string()
  .trim()
  .max(100)
  .transform((v) => v.replace(/[\u0000-\u001F\u007F]/g, '').trim());

function pickFirst(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

/**
 * Parses and normalizes Next.js `searchParams` into a safe `CatalogFilterState`.
 * Invalid or out-of-range values are dropped cleanly instead of throwing.
 */
export function parseCatalogSearchParams(
  raw: Record<string, string | string[] | undefined>
): CatalogFilterState {
  const qParsed = queryParamSchema.safeParse(pickFirst(raw.q));
  const minParsed = nonNegativeDecimalSchema.safeParse(pickFirst(raw.minPrice));
  const maxParsed = nonNegativeDecimalSchema.safeParse(pickFirst(raw.maxPrice));
  const sortRaw = pickFirst(raw.sort) ?? pickFirst(raw.sortBy);
  const sortParsed = sortParamSchema.safeParse(sortRaw);
  const pageParsed = pageParamSchema.safeParse(pickFirst(raw.page));
  const featuredRaw = pickFirst(raw.featured);

  const minPrice = minParsed.success ? minParsed.data : undefined;
  let maxPrice = maxParsed.success ? maxParsed.data : undefined;

  // Enforce minPrice <= maxPrice using Decimal string comparison
  if (minPrice && maxPrice && compareMoneyStrings(minPrice, maxPrice) === 1) {
    maxPrice = undefined;
  }

  return {
    q: qParsed.success && qParsed.data.length > 0 ? qParsed.data : undefined,
    minPrice,
    maxPrice,
    featured: featuredRaw === 'true' ? true : undefined,
    sort: sortParsed.success ? sortParsed.data : 'newest',
    page: pageParsed.success ? pageParsed.data : 1,
  };
}

export interface ResolvedCategoryTrail {
  node: CategoryNodeDto;
  trail: CategoryNodeDto[];
  children: CategoryNodeDto[];
}

/**
 * Walks the cached category tree along URL slug segments (e.g. ['men', 'panjabi']).
 * Returns `null` if any segment is unknown (caller invokes `notFound()`).
 */
export function resolveCategoryTrailBySlugs(
  tree: CategoryNodeDto[],
  slugs: string[]
): ResolvedCategoryTrail | null {
  if (!Array.isArray(slugs) || slugs.length === 0) return null;

  const trail: CategoryNodeDto[] = [];
  let level = tree;

  for (const rawSlug of slugs) {
    const slug = decodeURIComponent(rawSlug);
    const match = level.find((n) => n.slug === slug);
    if (!match) return null;
    trail.push(match);
    level = match.children;
  }

  const node = trail[trail.length - 1];
  if (!node) return null;

  return { node, trail, children: node.children };
}

/**
 * Finds the category breadcrumb trail for a product's `categoryId` in the cached tree.
 */
export function findCategoryTrailById(
  tree: CategoryNodeDto[],
  categoryId: string | null | undefined
): CategoryNodeDto[] {
  if (!categoryId) return [];
  const walk = (nodes: CategoryNodeDto[], path: CategoryNodeDto[]): CategoryNodeDto[] | null => {
    for (const node of nodes) {
      const nextPath = [...path, node];
      if (node.id === categoryId) return nextPath;
      if (node.children.length > 0) {
        const found = walk(node.children, nextPath);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(tree, []) ?? [];
}
