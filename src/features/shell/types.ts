export interface SiteConfigDto {
  storeName: string;
  tagline: string;
  logo: string | null;
  favicon: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  supportHours: string | null;
  socialLinks: Record<string, string>;
  seoDefaults: {
    titleTemplate?: string;
    description?: string;
  };
}

export interface AnnouncementBannerDto {
  id: string;
  title: string;
  subtitle?: string | null;
  linkUrl?: string | null;
  ctaText?: string | null;
}

export interface CategoryNodeDto {
  id: string;
  name: string;
  slug: string;
  href: string;
  image: string | null;
  productCount: number;
  depth: number;
  children: CategoryNodeDto[];
}

export interface PublicPageNavDto {
  slug: string;
  title: string;
  type?: string | null;
}

export interface ShellData {
  siteConfig: SiteConfigDto;
  announcements: AnnouncementBannerDto[];
  categories: CategoryNodeDto[];
  pages: PublicPageNavDto[];
}
