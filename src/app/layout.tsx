import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Cormorant_Garamond, Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google';
import { ThemeProvider } from '@/components/common/theme-provider';
import { LazyToaster } from '@/components/common/lazy-toaster';
import { SessionBootstrap } from '@/features/auth/components/session-bootstrap';
import { getPublicConfig } from '@/lib/config';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { Providers } from '@/lib/query/providers';
import './globals.css';

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heading',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bangla',
  display: 'swap',
});

const publicConfig = getPublicConfig();

export const metadata: Metadata = {
  metadataBase: new URL(publicConfig.NEXT_PUBLIC_SITE_URL),
  title: {
    default: publicConfig.NEXT_PUBLIC_APP_NAME,
    template: `%s | ${publicConfig.NEXT_PUBLIC_APP_NAME}`,
  },
  description: 'Curated modern fashion and lifestyle essentials in Bangladesh.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf8f5' },
    { media: '(prefers-color-scheme: dark)', color: '#161412' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable} ${hindSiliguri.variable}`}
    >
      <body className="min-h-screen overflow-x-clip bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          <Providers>
            <SessionBootstrap />
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
            >
              {UI_STRINGS.accessibility.skipToContent}
            </a>
            {children}
            <LazyToaster />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
