import { describe, expect, it } from 'vitest';
import { buildCategoryNavTree, buildCategorySlugToIdMap, MAX_CATEGORY_DEPTH } from './category-tree';

describe('src/features/shell/category-tree', () => {
  it('builds sorted nested hrefs and slug->id map while skipping inactive nodes', () => {
    const tree = buildCategoryNavTree([
      {
        id: 'c2',
        name: 'Men',
        slug: 'men',
        sortOrder: 2,
        children: [
          {
            id: 'c2-1',
            name: 'Blazers',
            slug: 'blazers',
            sortOrder: 1,
            children: [],
          },
          {
            id: 'c2-inactive',
            name: 'Hidden',
            slug: 'hidden',
            isActive: false,
            children: [],
          },
        ],
      },
      {
        id: 'c1',
        name: 'Women',
        slug: 'women',
        sortOrder: 1,
        children: [],
      },
    ]);

    expect(tree.map((n) => n.slug)).toEqual(['women', 'men']);
    expect(tree[1]?.children).toHaveLength(1);
    expect(tree[1]?.children[0]?.href).toBe('/categories/men/blazers');

    const slugMap = buildCategorySlugToIdMap(tree);
    expect(slugMap).toEqual({
      women: 'c1',
      men: 'c2',
      blazers: 'c2-1',
    });
  });

  it('caps recursion safely at MAX_CATEGORY_DEPTH', () => {
    let deepNode = { id: 'leaf', name: 'Leaf', slug: 'leaf', children: [] as Array<{ id: string; name: string; slug: string; children: unknown[] }> };
    for (let i = 0; i < MAX_CATEGORY_DEPTH + 3; i++) {
      deepNode = { id: `n${i}`, name: `N${i}`, slug: `n${i}`, children: [deepNode] };
    }
    const tree = buildCategoryNavTree([deepNode as never]);
    let depth = 0;
    let cursor = tree[0];
    while (cursor) {
      depth += 1;
      cursor = cursor.children[0];
    }
    expect(depth).toBe(MAX_CATEGORY_DEPTH);
  });
});
