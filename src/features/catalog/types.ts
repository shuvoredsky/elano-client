import type { ProductCardDto } from '@/features/home/types';

export const CATALOG_SORT_OPTIONS = [
  'newest',
  'popular',
  'price_asc',
  'price_desc',
  'name_asc',
  'name_desc',
] as const;

export type CatalogSortOption = (typeof CATALOG_SORT_OPTIONS)[number];

export const CATALOG_PAGE_SIZE = 12;

export interface CatalogFilterState {
  q?: string;
  minPrice?: string;
  maxPrice?: string;
  featured?: boolean;
  sort: CatalogSortOption;
  page: number;
}

export interface CatalogPagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ProductListResult {
  items: ProductCardDto[];
  pagination: CatalogPagination;
}

export interface ProductVariantDto {
  id: string;
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string | null;
  attributes: Record<string, string>;
  isActive: boolean;
}

export interface ProductImageDto {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  zoomUrl?: string | null;
  altText: string;
  isPrimary: boolean;
  sortOrder: number;
  variantId: string | null;
}

export interface ProductDetailDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription: string | null;
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  freeShipping: boolean;
  specifications: Record<string, string>;
  price: string;
  compareAtPrice: string | null;
  discountLabel: string | null;
  isFeatured: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  variants: ProductVariantDto[];
  images: ProductImageDto[];
}

export interface ReviewItemDto {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  authorName: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface ReviewsSummaryDto {
  averageRating: number;
  totalReviews: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
}

export interface ReviewsPageDto {
  summary: ReviewsSummaryDto;
  items: ReviewItemDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
