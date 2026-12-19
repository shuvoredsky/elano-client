import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import { serverFetch } from '@/lib/api/server-fetch';
import { reportError } from '@/lib/errors';
import { getServerConfig } from '@/lib/server-config';
import { mapRawBanner, mapRawProductToCard } from './mappers';
import type { FlashSaleDto, HomeBannerDto, HomeSectionDto, ProductCardDto } from './types';

const rawSectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  displayOrder: z.number().optional().default(0),
});

const rawFlashSaleSchema = z.object({
  id: z.string(),
  name: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  items: z
    .array(
      z.object({
        product: z.unknown().optional(),
      })
    )
    .optional(),
});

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

export const getHomeBanners = cache(
  async (placement: 'HOME_HERO' | 'HOME_SECONDARY'): Promise<HomeBannerDto[]> => {
    try {
      const res = await serverFetch<unknown[]>(`/public/banners?placement=${placement}`, {
        revalidate: 300,
        tags: ['banners'],
      });
      if (!Array.isArray(res.data)) return [];
      const devBase = getDevApiBase();
      return res.data
        .map((item) => mapRawBanner(item, devBase))
        .filter((b): b is HomeBannerDto => b !== null)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    } catch (err) {
      reportError(err, { scope: `home:banners:${placement}` });
      return [];
    }
  }
);

export const getHomeSections = cache(async (): Promise<HomeSectionDto[]> => {
  try {
    const res = await serverFetch<unknown[]>('/public/sections', {
      revalidate: 120,
      tags: ['sections'],
    });
    if (!Array.isArray(res.data)) return [];
    const sections: HomeSectionDto[] = [];
    for (const raw of res.data) {
      const parsed = rawSectionSchema.safeParse(raw);
      if (parsed.success) {
        sections.push({
          id: parsed.data.id,
          name: parsed.data.name,
          slug: parsed.data.slug,
          description: parsed.data.description ?? null,
          displayOrder: parsed.data.displayOrder,
        });
      }
    }
    return sections.sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (err) {
    reportError(err, { scope: 'home:sections' });
    return [];
  }
});

export const getSectionProducts = cache(
  async (slug: string, limit = 8): Promise<ProductCardDto[]> => {
    try {
      const res = await serverFetch<unknown>(
        `/public/sections/${encodeURIComponent(slug)}/products?limit=${limit}`,
        {
          revalidate: 120,
          tags: ['sections'],
        }
      );
      const rawList = Array.isArray(res.data)
        ? res.data
        : res.data &&
            typeof res.data === 'object' &&
            'items' in res.data &&
            Array.isArray((res.data as { items: unknown[] }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      const devBase = getDevApiBase();
      return rawList
        .map((item) => mapRawProductToCard(item, devBase))
        .filter((p): p is ProductCardDto => p !== null);
    } catch (err) {
      reportError(err, { scope: `home:section-products:${slug}` });
      return [];
    }
  }
);

export const getActiveFlashSale = cache(async (): Promise<FlashSaleDto | null> => {
  try {
    const res = await serverFetch<unknown[]>('/flash-sales', {
      revalidate: 60,
      tags: ['flash-sales'],
    });
    if (!Array.isArray(res.data) || res.data.length === 0) return null;
    const now = Date.now();
    const devBase = getDevApiBase();

    for (const raw of res.data) {
      const parsed = rawFlashSaleSchema.safeParse(raw);
      if (!parsed.success) continue;
      const sale = parsed.data;
      const endsAtMs = Date.parse(sale.endsAt);
      if (!Number.isFinite(endsAtMs) || endsAtMs <= now) continue;

      const products = (sale.items ?? [])
        .map((it) => (it.product ? mapRawProductToCard(it.product, devBase, { isFlashSale: true }) : null))
        .filter((p): p is ProductCardDto => p !== null);

      return {
        id: sale.id,
        name: sale.name,
        startsAt: sale.startsAt,
        endsAt: sale.endsAt,
        products,
      };
    }
    return null;
  } catch (err) {
    reportError(err, { scope: 'home:flash-sales' });
    return null;
  }
});

export const getFeaturedProducts = cache(async (limit = 8): Promise<ProductCardDto[]> => {
  try {
    const res = await serverFetch<unknown[]>(`/products/featured?limit=${limit}`, {
      revalidate: 120,
      tags: ['products'],
    });
    if (!Array.isArray(res.data)) return [];
    const devBase = getDevApiBase();
    return res.data
      .slice(0, limit)
      .map((item) => mapRawProductToCard(item, devBase))
      .filter((p): p is ProductCardDto => p !== null);
  } catch (err) {
    reportError(err, { scope: 'home:featured' });
    return [];
  }
});

export const getNewArrivals = cache(async (limit = 8): Promise<ProductCardDto[]> => {
  try {
    const res = await serverFetch<unknown[]>(`/products?sortBy=newest&limit=${limit}`, {
      revalidate: 120,
      tags: ['products'],
    });
    if (!Array.isArray(res.data)) return [];
    const devBase = getDevApiBase();
    return res.data
      .slice(0, limit)
      .map((item) => mapRawProductToCard(item, devBase))
      .filter((p): p is ProductCardDto => p !== null);
  } catch (err) {
    reportError(err, { scope: 'home:new-arrivals' });
    return [];
  }
});
