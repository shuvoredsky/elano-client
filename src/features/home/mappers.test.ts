import { describe, expect, it } from 'vitest';
import { mapRawBanner, mapRawProductToCard } from './mappers';

describe('src/features/home/mappers', () => {
  it('maps product with pricing DTO and single active variant cleanly without float math', () => {
    const card = mapRawProductToCard({
      id: 'p1',
      slug: 'linen-blazer',
      name: 'Tailored Linen Blazer',
      pricing: {
        mrp: '2200.00',
        sellingPrice: '1980.00',
        discountType: 'PERCENTAGE',
        discountValue: '10.00',
      },
      variants: [{ id: 'v1', price: '1980.00', compareAtPrice: '2200.00', isActive: true }],
      images: [{ url: 'https://res.cloudinary.com/diano/blazer.webp', isPrimary: true }],
    });

    expect(card).not.toBeNull();
    expect(card?.price).toBe('1980.00');
    expect(card?.compareAtPrice).toBe('2200.00');
    expect(card?.discountLabel).toBe('Save 10%');
    expect(card?.defaultVariantId).toBe('v1');
    expect(card?.singleVariantId).toBe('v1');
    expect(card?.isOutOfStock).toBe(false);
  });

  it('sets singleVariantId to null for multi-variant products and hides unsafe banner URLs', () => {
    const card = mapRawProductToCard({
      id: 'p2',
      slug: 'cotton-panjabi',
      name: 'Cotton Panjabi',
      variants: [
        { id: 'v1', price: '1850.00', isActive: true },
        { id: 'v2', price: '1950.00', isActive: true },
      ],
    });

    expect(card?.defaultVariantId).toBe('v1');
    expect(card?.singleVariantId).toBeNull();

    const banner = mapRawBanner({
      id: 'b1',
      placement: 'HOME_HERO',
      title: 'Winter Edit',
      linkUrl: 'javascript:alert(1)',
    });
    expect(banner?.linkUrl).toBeNull();
  });
});
