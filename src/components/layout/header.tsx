import Link from 'next/link';
import type { AnnouncementBannerDto, CategoryNodeDto, SiteConfigDto } from '@/features/shell/types';
import { Container } from '@/components/common/container';
import { SafeImage } from '@/components/common/safe-image';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { AnnouncementBar } from './announcement-bar';
import { DesktopNav } from './desktop-nav';
import { HeaderActions, HeaderMobileTrigger } from './header-actions';

export interface HeaderProps {
  siteConfig: SiteConfigDto;
  announcements: AnnouncementBannerDto[];
  categories: CategoryNodeDto[];
}

export function Header({ siteConfig, announcements, categories }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full bg-background/95 backdrop-blur-sm">
      {/* Top editorial sand utility bar */}
      <div className="border-b border-border bg-surface">
        <Container className="flex min-h-9 items-center justify-between gap-4 py-1.5">
          <div className="min-w-0 flex-1">
            <AnnouncementBar announcements={announcements} />
          </div>
          <div className="flex shrink-0 items-center gap-4 text-xs text-muted-foreground">
            <Link href="/track-order" className="transition-colors hover:text-foreground">
              {UI_STRINGS.utilityBar.trackOrder}
            </Link>
            <Link href="/contact" className="transition-colors hover:text-foreground">
              {UI_STRINGS.utilityBar.helpCenter}
            </Link>
          </div>
        </Container>
      </div>

      {/* Main sticky navigation bar */}
      <div className="relative border-b border-border">
        <Container className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <HeaderMobileTrigger storeName={siteConfig.storeName} categories={categories} />
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-serif text-2xl font-medium tracking-[0.14em] text-foreground uppercase"
            >
              {siteConfig.logo ? (
                <SafeImage
                  src={siteConfig.logo}
                  alt={siteConfig.storeName}
                  width={120}
                  height={32}
                  priority
                  className="h-7 w-auto object-contain"
                  fallbackText={siteConfig.storeName}
                  fallbackClassName="bg-transparent text-xl font-serif tracking-[0.14em] text-foreground"
                />
              ) : (
                <span>{siteConfig.storeName}</span>
              )}
            </Link>
          </div>

          <DesktopNav categories={categories} />

          <HeaderActions />
        </Container>
      </div>
    </header>
  );
}
