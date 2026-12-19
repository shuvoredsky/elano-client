import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import { mapRawBanner, mapRawProductToCard, resolveMediaUrl } from '@/features/home/mappers';
import type { HomeBannerDto, ProductCardDto } from '@/features/home/types';
import { serverFetch } from '@/lib/api/server-fetch';
import { reportError } from '@/lib/errors';
import { compareMoneyStrings, isZeroMoney } from '@/lib/money';
import { getServerConfig } from '@/lib/server-config';
import {
  CATALOG_PAGE_SIZE,
  type CatalogFilterState,
  type ProductDetailDto,
  type ProductImageDto,
  type ProductListResult,
  type ProductVariantDto,
  type ReviewsPageDto,
} from './types';

function getDevApiBase(): string | undefined {
  try {
    const base = getServerConfig().API_BASE_URL;
    if (
      process.env.NODE_ENV !== 'production' ||
      base.startsWith('http://localhost') ||
      base.startsWith('http://127.0.0.1')
    ) {
      return base;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

const rawDetailSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  shortDescription: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  category: z
    .object({
      id: z.string(),
      name: z.string(),
      slug: z.string(),
    })
    .nullable()
    .optional(),
  freeShipping: z.boolean().optional().default(false),
  specifications: z.record(z.string(), z.unknown()).nullable().optional(),
  pricing: z
    .object({
      mrp: z.string().nullable().optional(),
      sellingPrice: z.string().nullable().optional(),
      discountType: z.string().nullable().optional(),
      discountValue: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  isFeatured: z.boolean().optional().default(false),
  metaTitle: z.string().nullable().optional(),
  metaDescription: z.string().nullable().optional(),
  variants: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().optional().default('Default'),
        sku: z.string().optional().default(''),
        price: z.union([z.string(), z.number()]).transform((v) => String(v)),
        compareAtPrice: z
          .union([z.string(), z.number()])
          .nullable()
          .optional()
          .transform((v) => (v === null || v === undefined ? null : String(v))),
        attributes: z.record(z.string(), z.unknown()).nullable().optional(),
        isActive: z.boolean().optional().default(true),
      })
    )
    .optional()
    .default([]),
  images: z
    .array(
      z.object({
        id: z.string(),
        url: z.string(),
        responsiveUrls: z
          .object({
            original: z.string().nullable().optional(),
            thumbnail: z.string().nullable().optional(),
            card: z.string().nullable().optional(),
            detail: z.string().nullable().optional(),
            zoom: z.string().nullable().optional(),
          })
          .nullable()
          .optional(),
        altText: z.string().nullable().optional(),
        isPrimary: z.boolean().optional().default(false),
        sortOrder: z.number().optional().default(0),
        variantId: z.string().nullable().optional(),
      })
    )
    .optional()
    .default([]),
});

interface RawProductListEnvelope {
  success: true;
  data: unknown[];
  meta?: {
    pagination?: {
      page?: number;
      limit?: number;
      totalItems?: number;
      totalPages?: number;
      hasNextPage?: boolean;
      hasPrevPage?: boolean;
    };
  };
}

export async function getProductList(
  filters: CatalogFilterState,
  options?: { categoryId?: string }
): Promise<ProductListResult> {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  params.set('limit', String(CATALOG_PAGE_SIZE));
  params.set('sortBy', filters.sort);
  if (options?.categoryId) params.set('categoryId', options.categoryId);
  if (filters.q) params.set('q', filters.q);
  if (filters.minPrice) params.set('minPrice', filters.minPrice);
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  if (filters.featured) params.set('featured', 'true');

  try {
    const res = (await serverFetch<unknown[]>(`/products?${params.toString()}`, {
      revalidate: 60,
      tags: ['products'],
    })) as unknown as RawProductListEnvelope;

    const devBase = getDevApiBase();
    const items = Array.isArray(res.data)
      ? res.data
          .map((item) => mapRawProductToCard(item, devBase))
          .filter((p): p is ProductCardDto => p !== null)
      : [];

    const pag = res.meta?.pagination;
    const totalItems = typeof pag?.totalItems === 'number' ? pag.totalItems : items.length;
    const totalPages = Math.max(
      1,
      typeof pag?.totalPages === 'number'
        ? pag.totalPages
        : Math.ceil(totalItems / CATALOG_PAGE_SIZE)
    );

    return {
      items,
      pagination: {
        page: typeof pag?.page === 'number' ? pag.page : filters.page,
        limit: CATALOG_PAGE_SIZE,
        totalItems,
        totalPages,
        hasNextPage: pag?.hasNextPage ?? filters.page < totalPages,
        hasPrevPage: pag?.hasPrevPage ?? filters.page > 1,
      },
    };
  } catch (err) {
    reportError(err, { scope: 'catalog:list' });
    return {
      items: [],
      pagination: {
        page: filters.page,
        limit: CATALOG_PAGE_SIZE,
        totalItems: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  }
}

export const getProductDetailBySlug = cache(async (slug: string): Promise<ProductDetailDto | null> => {
  try {
    const res = await serverFetch<unknown>(`/products/${encodeURIComponent(slug)}`, {
      revalidate: 120,
      tags: ['products', `product:${slug}`],
    });
    const parsed = rawDetailSchema.safeParse(res.data);
    if (!parsed.success) return null;
    const d = parsed.data;
    const devBase = getDevApiBase();

    const variants: ProductVariantDto[] = d.variants.map((v) => {
      const attrs: Record<string, string> = {};
      if (v.attributes && typeof v.attributes === 'object') {
        for (const [k, val] of Object.entries(v.attributes)) {
          if (val !== null && val !== undefined && String(val).trim() !== '') {
            attrs[k] = String(val).trim();
          }
        }
      }
      return {
        id: v.id,
        name: v.name,
        sku: v.sku,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        attributes: attrs,
        isActive: v.isActive,
      };
    });

    const images: ProductImageDto[] = d.images
      .map((img): ProductImageDto | null => {
        const isLocalRelative = img.url.trim().startsWith('/uploads/');
        const resolved =
          resolveMediaUrl(img.url, devBase) ??
          resolveMediaUrl(img.responsiveUrls?.detail, devBase);
        if (!resolved) return null;
        const thumbnailUrl = isLocalRelative
          ? resolved
          : (resolveMediaUrl(img.responsiveUrls?.thumbnail, devBase) ?? resolved);
        const zoomUrl = isLocalRelative
          ? resolved
          : (resolveMediaUrl(img.responsiveUrls?.zoom, devBase) ??
            resolveMediaUrl(img.responsiveUrls?.detail, devBase) ??
            resolved);
        return {
          id: img.id,
          url: resolved,
          thumbnailUrl,
          zoomUrl,
          altText: img.altText?.trim() || d.name,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
          variantId: img.variantId ?? null,
        };
      })
      .filter((img): img is ProductImageDto => img !== null)
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder);

    const firstActive = variants.find((v) => v.isActive) ?? variants[0];
    const price = d.pricing?.sellingPrice ?? firstActive?.price ?? '0.00';
    const rawCompare = d.pricing?.mrp ?? firstActive?.compareAtPrice ?? null;
    const compareAtPrice =
      rawCompare && !isZeroMoney(rawCompare) && compareMoneyStrings(rawCompare, price) === 1
        ? rawCompare
        : null;

    let discountLabel: string | null = null;
    if (
      compareAtPrice &&
      d.pricing?.discountType === 'PERCENTAGE' &&
      d.pricing.discountValue &&
      !isZeroMoney(d.pricing.discountValue)
    ) {
      discountLabel = `Save ${d.pricing.discountValue.replace(/\.0+$/, '')}%`;
    }

    const specifications: Record<string, string> = {};
    if (d.specifications && typeof d.specifications === 'object') {
      for (const [k, v] of Object.entries(d.specifications)) {
        if (v !== null && v !== undefined && String(v).trim() !== '') {
          specifications[k] = String(v).trim();
        }
      }
    }

    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      description: d.description ?? '',
      shortDescription: d.shortDescription?.trim() || null,
      categoryId: d.categoryId ?? null,
      category: d.category ?? null,
      freeShipping: d.freeShipping,
      specifications,
      price,
      compareAtPrice,
      discountLabel,
      isFeatured: d.isFeatured,
      metaTitle: d.metaTitle?.trim() || null,
      metaDescription: d.metaDescription?.trim() || null,
      variants,
      images,
    };
  } catch (err) {
    reportError(err, { scope: `catalog:detail:${slug}` });
    return null;
  }
});

export const getRelatedProducts = cache(async (slug: string): Promise<ProductCardDto[]> => {
  try {
    const res = await serverFetch<unknown[]>(`/products/${encodeURIComponent(slug)}/related`, {
      revalidate: 120,
      tags: ['products'],
    });
    if (!Array.isArray(res.data)) return [];
    const devBase = getDevApiBase();
    return res.data
      .map((item) => mapRawProductToCard(item, devBase))
      .filter((p): p is ProductCardDto => p !== null);
  } catch (err) {
    reportError(err, { scope: `catalog:related:${slug}` });
    return [];
  }
});

export const getCategoryTopBanners = cache(async (): Promise<HomeBannerDto[]> => {
  try {
    const res = await serverFetch<unknown[]>('/public/banners?placement=CATEGORY_TOP', {
      revalidate: 300,
      tags: ['banners'],
    });
    if (!Array.isArray(res.data)) return [];
    const devBase = getDevApiBase();
    return res.data
      .map((item) => mapRawBanner(item, devBase))
      .filter((b): b is HomeBannerDto => b !== null);
  } catch {
    return [];
  }
});

export const getProductReviewsServer = cache(
  async (slug: string, page = 1, limit = 5): Promise<ReviewsPageDto> => {
    const empty: ReviewsPageDto = {
      summary: {
        averageRating: 0,
        totalReviews: 0,
        distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 },
      },
      items: [],
      meta: { page, limit, total: 0, totalPages: 1 },
    };

    try {
      const res = await serverFetch<ReviewsPageDto>(
        `/products/${encodeURIComponent(slug)}/reviews?page=${page}&limit=${limit}`,
        { revalidate: 60, tags: [`reviews:${slug}`] }
      );
      return res.data ?? empty;
    } catch {
      return empty;
    }
  }
);
