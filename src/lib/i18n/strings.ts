/**
 * Centralized static UI copy (English).
 * Structured so Bangla translations can be added later without refactoring components.
 */
export const UI_STRINGS = {
  accessibility: {
    skipToContent: 'Skip to main content',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    toggleTheme: 'Toggle color theme',
    dismissAnnouncement: 'Dismiss announcement',
    searchLabel: 'Search products',
    mobileNavLabel: 'Mobile navigation',
    primaryNavLabel: 'Primary navigation',
    footerNavLabel: 'Footer navigation',
    ratingOutOfFive: (rating: number) => `${rating.toFixed(1)} out of 5 stars`,
  },
  utilityBar: {
    trackOrder: 'Track Order',
    helpCenter: 'Help Center',
  },
  header: {
    searchPlaceholder: 'Search products...',
    searchSubmit: 'Search',
    newIn: 'New In',
    shop: 'Shop',
    account: 'Account',
    wishlist: 'Wishlist',
    cart: 'Cart',
    signIn: 'Sign In',
    createAccount: 'Create Account',
    myAccount: 'My Account',
    myOrders: 'My Orders',
    categoriesTitle: 'Categories',
    allProducts: 'All Products',
  },
  footer: {
    shopHeading: 'Shop',
    customerCareHeading: 'Customer Care',
    pagesHeading: 'Information',
    contactHeading: 'Contact Us',
    trackOrder: 'Track Order',
    contactUs: 'Contact Us',
    paymentNote: 'Accepted Payments:',
    paymentMethods: 'Cash on Delivery (COD) · SSLCOMMERZ (Cards, bKash, Nagad)',
    allRightsReserved: 'All rights reserved.',
  },
  mobileNav: {
    home: 'Home',
    categories: 'Shop',
    cart: 'Cart',
    wishlist: 'Wishlist',
    account: 'Account',
  },
  checkout: {
    secureCheckout: 'Secure Checkout',
    backToCart: 'Back to Cart',
  },
  errors: {
    notFoundTitle: 'Page Not Found',
    notFoundDescription: 'The page you are looking for does not exist or may have been moved.',
    backToHome: 'Back to Home',
    genericErrorTitle: 'Something went wrong',
    genericErrorDescription: 'We could not load this section right now. Please try again.',
    retry: 'Try Again',
  },
  common: {
    viewAll: 'View All',
    saleBadge: 'Sale',
    outOfStock: 'Out of Stock',
  },
} as const;
