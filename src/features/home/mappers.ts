import { z } from 'zod';
import { compareMoneyStrings, isZeroMoney } from '@/lib/money';
import { isSafeUrl } from '@/lib/security/url';
import type { HomeBannerDto, ProductCardDto } from './types';

export const rawBannerSchema = z.object({
  id: z.string(),
  placement: z.enum(['HOME_HERO', 'HOME_SECONDARY']).catch('HOME_HERO'),
  title: z.string().nullable().optional(),
  subtitle: z.string().nullable().optional(),
  desktopImage: z.string().nullable().optional(),
  mobileImage: z.string().nullable().optional(),
  altText: z.string().nullable().optional(),
  linkUrl: z.string().nullable().optional(),
  ctaText: z.string().nullable().optional(),
  sortOrder: z.number().optional().default(0),
});

const rawVariantSchema = z.object({
  id: z.string(),
  price: z.union([z.string(), z.number()]).transform((v) => String(v)),
  compareAtPrice: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? null : String(v))),
  isActive: z.boolean().optional().default(true),
});

const rawResponsiveUrlsSchema = z
  .object({
    original: z.string().nullable().optional(),
    thumbnail: z.string().nullable().optional(),
    card: z.string().nullable().optional(),
    detail: z.string().nullable().optional(),
    zoom: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const rawImageSchema = z.object({
  url: z.string(),
  responsiveUrls: rawResponsiveUrlsSchema,
  altText: z.string().nullable().optional(),
  isPrimary: z.boolean().optional(),
  sortOrder: z.number().optional(),
});

export const rawProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  isFeatured: z.boolean().optional().default(false),
  pricing: z
    .object({
      mrp: z.string().nullable().optional(),
      sellingPrice: z.string().nullable().optional(),
      discountType: z.string().nullable().optional(),
      discountValue: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  minPrice: z.union([z.string(), z.number()]).nullable().optional(),
  price: z.union([z.string(), z.number()]).nullable().optional(),
  compareAtPrice: z.union([z.string(), z.number()]).nullable().optional(),
  thumbnailUrl: z.string().nullable().optional(),
  averageRating: z.number().nullable().optional(),
  reviewCount: z.number().nullable().optional(),
  variants: z.array(rawVariantSchema).optional(),
  images: z.array(rawImageSchema).optional(),
});

function isLocalApiOrigin(url: string): boolean {
  return (
    url.startsWith('http://localhost') ||
    url.startsWith('http://127.0.0.1') ||
    url.startsWith('https://localhost')
  );
}

export function resolveMediaUrl(
  raw: string | null | undefined,
  devApiBase?: string
): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/')) {
    if (devApiBase && (process.env.NODE_ENV !== 'production' || isLocalApiOrigin(devApiBase))) {
      return `${devApiBase.replace(/\/+$/, '')}${trimmed}`;
    }
    return null;
  }
  return isSafeUrl(trimmed) ? trimmed : null;
}

export function mapRawBanner(raw: unknown, devApiBase?: string): HomeBannerDto | null {
  const parsed = rawBannerSchema.safeParse(raw);
  if (!parsed.success) return null;
  const b = parsed.data;
  const desktopImage = resolveMediaUrl(b.desktopImage, devApiBase);
  const mobileImage = resolveMediaUrl(b.mobileImage, devApiBase);

  return {
    id: b.id,
    placement: b.placement,
    title: b.title?.trim() || '',
    subtitle: b.subtitle?.trim() || null,
    desktopImage,
    mobileImage,
    altText: b.altText?.trim() || b.title?.trim() || 'DIANO campaign banner',
    linkUrl: b.linkUrl && isSafeUrl(b.linkUrl) ? b.linkUrl.trim() : null,
    ctaText: b.ctaText?.trim() || null,
    sortOrder: b.sortOrder,
  };
}

export function mapRawProductToCard(
  raw: unknown,
  devApiBase?: string,
  options?: { isFlashSale?: boolean }
): ProductCardDto | null {
  const parsed = rawProductSchema.safeParse(raw);
  if (!parsed.success) return null;
  const p = parsed.data;

  const variants = p.variants ?? [];
  const activeVariants = variants.filter((v) => v.isActive !== false);
  const firstActive = activeVariants[0];

  const sellingPrice =
    p.pricing?.sellingPrice ??
    firstActive?.price ??
    (p.minPrice !== null && p.minPrice !== undefined ? String(p.minPrice) : null) ??
    (p.price !== null && p.price !== undefined ? String(p.price) : null) ??
    '0.00';

  const rawCompareAt =
    p.pricing?.mrp ??
    firstActive?.compareAtPrice ??
    (p.compareAtPrice !== null && p.compareAtPrice !== undefined ? String(p.compareAtPrice) : null);

  const compareAtPrice =
    rawCompareAt &&
    !isZeroMoney(rawCompareAt) &&
    compareMoneyStrings(rawCompareAt, sellingPrice) === 1
      ? rawCompareAt
      : null;

  let discountLabel: string | null = null;
  if (
    compareAtPrice &&
    p.pricing?.discountType === 'PERCENTAGE' &&
    p.pricing.discountValue &&
    !isZeroMoney(p.pricing.discountValue)
  ) {
    const cleanPct = p.pricing.discountValue.replace(/\.0+$/, '');
    discountLabel = `Save ${cleanPct}%`;
  }

  const primaryImg =
    p.images?.find((img) => img.isPrimary) ??
    p.images?.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))[0];

  const imageUrl =
    resolveMediaUrl(primaryImg?.url ?? p.thumbnailUrl, devApiBase) ??
    resolveMediaUrl(primaryImg?.responsiveUrls?.card, devApiBase) ??
    resolveMediaUrl(primaryImg?.responsiveUrls?.detail, devApiBase);

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    imageUrl,
    imageAlt: primaryImg?.altText?.trim() || p.name,
    price: sellingPrice,
    compareAtPrice,
    discountLabel,
    rating: typeof p.averageRating === 'number' && p.averageRating > 0 ? p.averageRating : null,
    reviewCount: typeof p.reviewCount === 'number' && p.reviewCount > 0 ? p.reviewCount : null,
    isFeatured: p.isFeatured,
    isFlashSale: options?.isFlashSale ?? false,
    isOutOfStock: variants.length > 0 && activeVariants.length === 0,
    defaultVariantId: firstActive?.id ?? null,
    singleVariantId: activeVariants.length === 1 ? (firstActive?.id ?? null) : null,
  };
}
