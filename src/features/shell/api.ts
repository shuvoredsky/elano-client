import 'server-only';
import { cache } from 'react';
import { getPublicConfig } from '@/lib/config';
import { getServerConfig } from '@/lib/server-config';
import { serverFetch } from '@/lib/api/server-fetch';
import { isSafeUrl } from '@/lib/security/url';
import { buildCategoryNavTree, type RawCategoryItem } from './category-tree';
import type {
  AnnouncementBannerDto,
  CategoryNodeDto,
  PublicPageNavDto,
  ShellData,
  SiteConfigDto,
} from './types';

const SHELL_REVALIDATE_SECONDS = 300;

interface RawSiteConfig {
  storeName?: string | null;
  tagline?: string | null;
  logo?: string | null;
  favicon?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  supportHours?: string | null;
  socialLinks?: Record<string, unknown> | null;
  seoDefaults?: {
    titleTemplate?: string;
    description?: string;
  } | null;
  contact?: {
    supportPhone?: string | null;
    supportEmail?: string | null;
    supportHours?: string | null;
    address?: string | null;
  } | null;
}

interface RawBanner {
  id: string;
  title?: string | null;
  subtitle?: string | null;
  linkUrl?: string | null;
  ctaText?: string | null;
}

interface RawPageNav {
  slug: string;
  title: string;
  type?: string | null;
}

function resolveMediaUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/')) {
    if (process.env.NODE_ENV !== 'production') {
      const { API_BASE_URL } = getServerConfig();
      return `${API_BASE_URL}${trimmed}`;
    }
    return null;
  }
  return isSafeUrl(trimmed) ? trimmed : null;
}

function sanitizeSocialLinks(raw: Record<string, unknown> | null | undefined): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string' && isSafeUrl(value)) {
      result[key] = value.trim();
    }
  }
  return result;
}

function getFallbackSiteConfig(): SiteConfigDto {
  const { NEXT_PUBLIC_APP_NAME } = getPublicConfig();
  return {
    storeName: NEXT_PUBLIC_APP_NAME,
    tagline: '',
    logo: null,
    favicon: null,
    phone: null,
    email: null,
    address: null,
    supportHours: null,
    socialLinks: {},
    seoDefaults: {},
  };
}

export const getSiteConfig = cache(async (): Promise<SiteConfigDto> => {
  try {
    const res = await serverFetch<RawSiteConfig>('/public/site-config', {
      revalidate: SHELL_REVALIDATE_SECONDS,
      tags: ['site-config'],
    });
    const d = res.data;
    const fallback = getFallbackSiteConfig();
    return {
      storeName: d.storeName?.trim() || fallback.storeName,
      tagline: d.tagline?.trim() || '',
      logo: resolveMediaUrl(d.logo),
      favicon: resolveMediaUrl(d.favicon),
      phone: d.phone?.trim() || d.contact?.supportPhone?.trim() || null,
      email: d.email?.trim() || d.contact?.supportEmail?.trim() || null,
      address: d.address?.trim() || d.contact?.address?.trim() || null,
      supportHours: d.supportHours?.trim() || d.contact?.supportHours?.trim() || null,
      socialLinks: sanitizeSocialLinks(d.socialLinks),
      seoDefaults: {
        titleTemplate: d.seoDefaults?.titleTemplate,
        description: d.seoDefaults?.description,
      },
    };
  } catch {
    return getFallbackSiteConfig();
  }
});

export const getAnnouncementBanners = cache(async (): Promise<AnnouncementBannerDto[]> => {
  try {
    const res = await serverFetch<RawBanner[]>('/public/banners?placement=ANNOUNCEMENT_BAR', {
      revalidate: SHELL_REVALIDATE_SECONDS,
      tags: ['banners'],
    });
    if (!Array.isArray(res.data)) return [];
    return res.data
      .filter((b) => Boolean(b.id) && Boolean(b.title?.trim()))
      .map((b) => ({
        id: b.id,
        title: b.title!.trim(),
        subtitle: b.subtitle?.trim() || null,
        linkUrl: b.linkUrl && isSafeUrl(b.linkUrl) ? b.linkUrl.trim() : null,
        ctaText: b.ctaText?.trim() || null,
      }));
  } catch {
    return [];
  }
});

export const getCategoryTree = cache(async (): Promise<CategoryNodeDto[]> => {
  try {
    const res = await serverFetch<RawCategoryItem[]>('/categories', {
      revalidate: SHELL_REVALIDATE_SECONDS,
      tags: ['categories'],
    });
    return buildCategoryNavTree(Array.isArray(res.data) ? res.data : []);
  } catch {
    return [];
  }
});

export const getPublicPagesNav = cache(async (): Promise<PublicPageNavDto[]> => {
  try {
    const res = await serverFetch<RawPageNav[]>('/public/pages', {
      revalidate: SHELL_REVALIDATE_SECONDS,
      tags: ['pages'],
    });
    if (!Array.isArray(res.data)) return [];
    return res.data
      .filter((p) => Boolean(p.slug) && Boolean(p.title))
      .map((p) => ({ slug: p.slug, title: p.title, type: p.type ?? null }));
  } catch {
    return [];
  }
});

export const getShellData = cache(async (): Promise<ShellData> => {
  const [siteConfig, announcements, categories, pages] = await Promise.all([
    getSiteConfig(),
    getAnnouncementBanners(),
    getCategoryTree(),
    getPublicPagesNav(),
  ]);
  return { siteConfig, announcements, categories, pages };
});
