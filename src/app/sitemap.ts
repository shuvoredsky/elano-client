import type { MetadataRoute } from 'next';
import { getCategoryTree, getPublicPagesNav } from '@/features/shell/api';
import type { CategoryNodeDto } from '@/features/shell/types';
import { serverFetch } from '@/lib/api/server-fetch';
import { getPublicConfig } from '@/lib/config';

export const dynamic = 'force-dynamic';

function flattenCategoryHrefs(nodes: CategoryNodeDto[], acc: string[] = []): string[] {
  for (const node of nodes) {
    if (node.href) acc.push(node.href);
    if (node.children.length > 0) flattenCategoryHrefs(node.children, acc);
  }
  return acc;
}

async function fetchProductSlugs(): Promise<Array<{ slug: string; updatedAt?: string }>> {
  try {
    const res = await serverFetch<unknown>('/products?page=1&limit=100', {
      revalidate: 300,
      tags: ['products'],
    });
    const payload = res.data;
    const list = Array.isArray(payload)
      ? payload
      : payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown }).items)
        ? ((payload as { items: unknown[] }).items)
        : [];

    const out: Array<{ slug: string; updatedAt?: string }> = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.slug === 'string' && rec.slug.trim()) {
        out.push({
          slug: rec.slug.trim(),
          updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : undefined,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { NEXT_PUBLIC_SITE_URL } = getPublicConfig();
  const base = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
  const now = new Date();

  const [categories, pages, products] = await Promise.all([
    getCategoryTree().catch(() => []),
    getPublicPagesNav().catch(() => []),
    fetchProductSlugs(),
  ]);

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/products`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
  ];

  for (const href of flattenCategoryHrefs(categories)) {
    entries.push({
      url: `${base}${href}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  for (const product of products) {
    entries.push({
      url: `${base}/products/${encodeURIComponent(product.slug)}`,
      lastModified: product.updatedAt ? new Date(product.updatedAt) : now,
      changeFrequency: 'daily',
      priority: 0.85,
    });
  }

  for (const page of pages) {
    entries.push({
      url: `${base}/pages/${encodeURIComponent(page.slug)}`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    });
  }

  return entries;
}
