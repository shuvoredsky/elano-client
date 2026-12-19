import type { MetadataRoute } from 'next';
import { getPublicConfig } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  const { NEXT_PUBLIC_SITE_URL } = getPublicConfig();
  const siteUrl = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/account',
          '/account/',
          '/checkout',
          '/checkout/',
          '/payment',
          '/payment/',
          '/cart',
          '/wishlist',
          '/track-order',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
          '/verify-email',
          '/api/',
          '/dev/',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
