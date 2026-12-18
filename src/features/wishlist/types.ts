export interface WishlistItemDto {
  id: string;
  productId: string;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  sku: string | null;
  price: string | null;
  compareAtPrice: string | null;
  thumbnailUrl: string | null;
  inventoryType: string;
  isAvailable: boolean;
  createdAt: string;
}

export interface WishlistDto {
  id: string;
  userId: string;
  totalItems: number;
  items: WishlistItemDto[];
}
