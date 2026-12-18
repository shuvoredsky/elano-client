/**
 * Centralized TanStack Query key factory for DIANO storefront client data.
 */
export const queryKeys = {
  cart: {
    all: ['cart'] as const,
    detail: () => [...queryKeys.cart.all, 'detail'] as const,
  },
  wishlist: {
    all: ['wishlist'] as const,
    list: () => [...queryKeys.wishlist.all, 'list'] as const,
  },
  checkout: {
    all: ['checkout'] as const,
    session: (sessionId: string) => [...queryKeys.checkout.all, 'session', sessionId] as const,
    shippingMethods: (district?: string) =>
      [...queryKeys.checkout.all, 'shipping-methods', district ?? 'default'] as const,
  },
  account: {
    all: ['account'] as const,
    profile: () => [...queryKeys.account.all, 'profile'] as const,
    addresses: () => [...queryKeys.account.all, 'addresses'] as const,
    orders: (page: number) => [...queryKeys.account.all, 'orders', page] as const,
    orderDetail: (orderId: string) => [...queryKeys.account.all, 'order', orderId] as const,
    returns: () => [...queryKeys.account.all, 'returns'] as const,
  },
  payments: {
    status: (orderId: string) => ['payments', 'status', orderId] as const,
  },
  reviews: {
    bySlug: (slug: string, page: number) => ['reviews', slug, page] as const,
  },
} as const;
