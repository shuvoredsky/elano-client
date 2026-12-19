import 'server-only';

import { serverFetch } from '@/lib/api/server-fetch';
import type { CmsBlock, CmsPageDto, PublishedLegalLink } from './types';

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNullableString(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function parseCmsPage(raw: unknown): CmsPageDto | null {
  const r = asRecord(raw);
  if (!r) return null;
  const slug = asString(r.slug);
  const title = asString(r.title);
  if (!slug || !title) return null;

  // Backend returns `content` array (fallback to `blocks` if ever aliased)
  const rawBlocks = Array.isArray(r.content)
    ? r.content
    : Array.isArray(r.blocks)
      ? r.blocks
      : [];
  const content: CmsBlock[] = rawBlocks.filter(
    (b): b is CmsBlock => Boolean(b && typeof b === 'object' && typeof (b as { type?: unknown }).type === 'string')
  );

  return {
    id: asString(r.id, slug),
    slug,
    type: asString(r.type, 'CUSTOM'),
    title,
    content,
    metaTitle: asNullableString(r.metaTitle),
    metaDescription: asNullableString(r.metaDescription),
    ogImage: asNullableString(r.ogImage),
    publishedAt: asNullableString(r.publishedAt),
    updatedAt: asNullableString(r.updatedAt),
  };
}

export async function getPublicPageBySlug(slug: string): Promise<CmsPageDto | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;
  try {
    const res = await serverFetch<unknown>(`/public/pages/${encodeURIComponent(cleanSlug)}`, {
      revalidate: 300,
      tags: ['pages', `page:${cleanSlug}`],
    });
    return parseCmsPage(res);
  } catch {
    return null;
  }
}

export async function getPublishedLegalLinks(): Promise<PublishedLegalLink[]> {
  try {
    const res = await serverFetch<unknown>('/public/pages', {
      revalidate: 300,
      tags: ['pages'],
    });
    if (!Array.isArray(res)) return [];
    const wanted = new Set(['terms', 'privacy-policy']);
    const out: PublishedLegalLink[] = [];
    for (const item of res) {
      const r = asRecord(item);
      if (!r) continue;
      const slug = asString(r.slug).toLowerCase();
      const title = asString(r.title);
      if (wanted.has(slug) && title) {
        out.push({ slug, title });
      }
    }
    return out;
  } catch {
    return [];
  }
}
