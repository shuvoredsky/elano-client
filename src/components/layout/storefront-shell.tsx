import type { ReactNode } from 'react';
import { getShellData } from '@/features/shell/api';
import { Header } from './header';
import { Footer } from './footer';
import { MobileBottomNav } from './mobile-bottom-nav';

export async function StorefrontShell({ children }: { children: ReactNode }) {
  const { siteConfig, announcements, categories, pages } = await getShellData();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header
        siteConfig={siteConfig}
        announcements={announcements}
        categories={categories}
      />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer siteConfig={siteConfig} categories={categories} pages={pages} />
      <MobileBottomNav />
    </div>
  );
}
