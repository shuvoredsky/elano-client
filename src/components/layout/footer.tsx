import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { CategoryNodeDto, PublicPageNavDto, SiteConfigDto } from '@/features/shell/types';
import { Container } from '@/components/common/container';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { safeHref } from '@/lib/security/url';

export interface FooterProps {
  siteConfig: SiteConfigDto;
  categories: CategoryNodeDto[];
  pages: PublicPageNavDto[];
}

export function Footer({ siteConfig, categories, pages }: FooterProps) {
  const year = new Date().getFullYear();
  const socialEntries = Object.entries(siteConfig.socialLinks);
  const topCategories = categories.slice(0, 6);

  return (
    <footer className="border-t border-border bg-background pb-20 md:pb-0">
      <Container className="py-12 md:py-16">
        <nav
          aria-label={UI_STRINGS.accessibility.footerNavLabel}
          className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5"
        >
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-2">
            <Link
              href="/"
              className="inline-block font-serif text-2xl font-medium tracking-[0.14em] text-foreground uppercase"
            >
              {siteConfig.storeName}
            </Link>
            {siteConfig.tagline ? (
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                {siteConfig.tagline}
              </p>
            ) : null}

            {socialEntries.length > 0 ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {socialEntries.map(([network, url]) => (
                  <a
                    key={network}
                    href={safeHref(url, '#')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded border border-border px-2.5 py-1 text-xs font-medium capitalize text-foreground/80 transition-colors hover:border-foreground hover:text-foreground"
                  >
                    {network}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {/* Shop Categories Column */}
          <div className="space-y-3">
            <h2 className="font-sans text-xs font-semibold tracking-wider text-foreground uppercase">
              {UI_STRINGS.footer.shopHeading}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {topCategories.map((cat) => (
                <li key={cat.id}>
                  <Link href={cat.href} className="transition-colors hover:text-foreground">
                    {cat.name}
                  </Link>
                </li>
              ))}
              {topCategories.length === 0 ? (
                <li>
                  <Link href="/" className="transition-colors hover:text-foreground">
                    {UI_STRINGS.header.allProducts}
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          {/* Customer Care + CMS Pages Column */}
          <div className="space-y-3">
            <h2 className="font-sans text-xs font-semibold tracking-wider text-foreground uppercase">
              {UI_STRINGS.footer.customerCareHeading}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/track-order" className="transition-colors hover:text-foreground">
                  {UI_STRINGS.footer.trackOrder}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-foreground">
                  {UI_STRINGS.footer.contactUs}
                </Link>
              </li>
              {pages.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`/pages/${encodeURIComponent(page.slug)}`}
                    className="transition-colors hover:text-foreground"
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details Column (real site-config fields only) */}
          <div className="space-y-3">
            <h2 className="font-sans text-xs font-semibold tracking-wider text-foreground uppercase">
              {UI_STRINGS.footer.contactHeading}
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {siteConfig.phone ? (
                <li className="flex items-start gap-2">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <a
                    href={safeHref(`tel:${siteConfig.phone}`, '#')}
                    className="transition-colors hover:text-foreground"
                  >
                    {siteConfig.phone}
                  </a>
                </li>
              ) : null}
              {siteConfig.email ? (
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <a
                    href={safeHref(`mailto:${siteConfig.email}`, '#')}
                    className="break-all transition-colors hover:text-foreground"
                  >
                    {siteConfig.email}
                  </a>
                </li>
              ) : null}
              {siteConfig.address ? (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{siteConfig.address}</span>
                </li>
              ) : null}
              {siteConfig.supportHours ? (
                <li className="text-xs text-muted-foreground/90">{siteConfig.supportHours}</li>
              ) : null}
            </ul>
          </div>
        </nav>
      </Container>

      <div className="border-t border-border bg-surface/60">
        <Container className="flex flex-col items-center justify-between gap-3 py-5 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {year} {siteConfig.storeName}. {UI_STRINGS.footer.allRightsReserved}
          </p>
          <p className="text-center sm:text-right">
            <span className="font-medium text-foreground">{UI_STRINGS.footer.paymentNote}</span>{' '}
            {UI_STRINGS.footer.paymentMethods}
          </p>
        </Container>
      </div>
    </footer>
  );
}
