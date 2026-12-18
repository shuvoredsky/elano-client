import type { CategoryNodeDto } from './types';

export const MAX_CATEGORY_DEPTH = 6;

export interface RawCategoryItem {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  productCount?: number;
  children?: RawCategoryItem[];
}

/**
 * Normalizes backend category tree into depth-safe nav nodes with full nested `/categories/...` hrefs.
 */
export function buildCategoryNavTree(
  rawItems: RawCategoryItem[],
  parentSlugs: string[] = [],
  depth = 1
): CategoryNodeDto[] {
  if (!Array.isArray(rawItems) || depth > MAX_CATEGORY_DEPTH) {
    return [];
  }

  return rawItems
    .filter((item) => item && item.isActive !== false && Boolean(item.id) && Boolean(item.slug))
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((item) => {
      const slugPath = [...parentSlugs, item.slug];
      return {
        id: item.id,
        name: item.name,
        slug: item.slug,
        href: `/categories/${slugPath.map((s) => encodeURIComponent(s)).join('/')}`,
        image: item.image ?? null,
        productCount: typeof item.productCount === 'number' ? item.productCount : 0,
        depth,
        children: buildCategoryNavTree(item.children ?? [], slugPath, depth + 1),
      };
    });
}

/**
 * Builds a `slug -> id` lookup map across all depths (used for `/categories/[...slug]` -> `GET /products?categoryId=...`).
 */
export function buildCategorySlugToIdMap(nodes: CategoryNodeDto[]): Record<string, string> {
  const map: Record<string, string> = {};
  const walk = (items: CategoryNodeDto[], depth: number) => {
    if (depth > MAX_CATEGORY_DEPTH) return;
    for (const node of items) {
      map[node.slug] = node.id;
      if (node.children.length > 0) {
        walk(node.children, depth + 1);
      }
    }
  };
  walk(nodes, 1);
  return map;
}
