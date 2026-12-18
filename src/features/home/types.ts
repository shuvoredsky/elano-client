export interface HomeBannerDto {
  id: string;
  placement: 'HOME_HERO' | 'HOME_SECONDARY';
  title: string;
  subtitle: string | null;
  desktopImage: string | null;
  mobileImage: string | null;
  altText: string;
  linkUrl: string | null;
  ctaText: string | null;
  sortOrder: number;
}

export interface ProductCardDto {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  imageAlt: string;
  price: string;
  compareAtPrice: string | null;
  discountLabel: string | null;
  rating: number | null;
  reviewCount: number | null;
  isFeatured: boolean;
  isFlashSale?: boolean;
  isOutOfStock: boolean;
  /** First active variant ID if present in list payload (enables wishlist heart). */
  defaultVariantId: string | null;
  /** Non-null ONLY when product has exactly one active variant (enables direct Add to Bag). */
  singleVariantId: string | null;
}

export interface HomeSectionDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
}

export interface FlashSaleDto {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  products: ProductCardDto[];
}
