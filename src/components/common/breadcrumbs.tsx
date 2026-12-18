import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getPublicConfig } from '@/lib/config';
import { serializeJsonLd } from '@/lib/seo/json-ld';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const { NEXT_PUBLIC_SITE_URL } = getPublicConfig();
  const base = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: `${base}${item.href.startsWith('/') ? item.href : `/${item.href}`}` } : {}),
    })),
  };
}

export function Breadcrumbs({
  items,
  includeJsonLd = false,
}: {
  items: BreadcrumbItem[];
  includeJsonLd?: boolean;
}) {
  if (items.length === 0) return null;

  return (
    <>
      {includeJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(buildBreadcrumbJsonLd(items)),
          }}
        />
      ) : null}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 ? (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                ) : null}
                {isLast || !item.href ? (
                  <span aria-current={isLast ? 'page' : undefined} className="font-medium text-foreground">
                    {item.label}
                  </span>
                ) : (
                  <Link href={item.href} className="transition-colors hover:text-foreground">
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
