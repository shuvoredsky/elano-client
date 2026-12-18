import { describe, expect, it } from 'vitest';
import {
  findCategoryTrailById,
  parseCatalogSearchParams,
  resolveCategoryTrailBySlugs,
} from './search-params';
import { serializeCatalogUrl } from './url-state';

describe('src/features/catalog/search-params & url-state', () => {
  it('parses valid params, drops invalid ones, and clamps minPrice > maxPrice', () => {
    expect(
      parseCatalogSearchParams({
        q: '  panjabi  ',
        minPrice: '500',
        maxPrice: '2000.50',
        sort: 'price_asc',
        page: '3',
        featured: 'true',
      })
    ).toEqual({
      q: 'panjabi',
      minPrice: '500',
      maxPrice: '2000.50',
      featured: true,
      sort: 'price_asc',
      page: 3,
    });

    // Invalid sort, negative price, page 0, and minPrice > maxPrice all gracefully normalize
    expect(
      parseCatalogSearchParams({
        minPrice: '2000',
        maxPrice: '500',
        sort: 'invalid_sort',
        page: '0',
      })
    ).toEqual({
      q: undefined,
      minPrice: '2000',
      maxPrice: undefined,
      featured: undefined,
      sort: 'newest',
      page: 1,
    });
  });

  it('serializes clean canonical URLs omitting default values', () => {
    expect(serializeCatalogUrl('/products', { sort: 'newest', page: 1 })).toBe('/products');
    expect(
      serializeCatalogUrl('/products', {
        q: 'linen',
        minPrice: '500',
        sort: 'price_desc',
        page: 2,
      })
    ).toBe('/products?q=linen&minPrice=500&sort=price_desc&page=2');
  });

  it('resolves multi-depth category slug trails and returns null for unknown slugs', () => {
    const tree = [
      {
        id: 'men',
        name: 'Men',
        slug: 'men',
        href: '/categories/men',
        image: null,
        productCount: 3,
        depth: 1,
        children: [
          {
            id: 'cotton',
            name: 'Cotton',
            slug: 'cotton2026',
            href: '/categories/men/cotton2026',
            image: null,
            productCount: 1,
            depth: 2,
            children: [],
          },
        ],
      },
    ];

    const resolved = resolveCategoryTrailBySlugs(tree, ['men', 'cotton2026']);
    expect(resolved?.node.id).toBe('cotton');
    expect(resolved?.trail.map((n) => n.slug)).toEqual(['men', 'cotton2026']);
    expect(resolveCategoryTrailBySlugs(tree, ['men', 'missing'])).toBeNull();
    expect(findCategoryTrailById(tree, 'cotton').map((n) => n.slug)).toEqual(['men', 'cotton2026']);
  });
});
