import Link from 'next/link';
import { Container } from '@/components/common/container';
import { getSiteConfig } from '@/features/shell/api';

export default async function HomePlaceholderPage() {
  const siteConfig = await getSiteConfig();

  return (
    <Container className="py-16 md:py-24">
      <div className="mx-auto max-w-2xl space-y-5 text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
          {siteConfig.storeName}
        </p>
        <h1 className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
          {siteConfig.tagline || 'Modern Fashion & Lifestyle Essentials'}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Storefront shell and design system are ready. Home page sections will be built in Task 4.
        </p>
        {process.env.NODE_ENV !== 'production' ? (
          <div className="pt-2">
            <Link
              href="/dev/design-system"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
            >
              Inspect Design System
            </Link>
          </div>
        ) : null}
      </div>
    </Container>
  );
}
