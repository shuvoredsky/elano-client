import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Container } from '@/components/common/container';
import { getPublicPageBySlug } from '@/features/cms/api';
import { CmsBlockRenderer } from '@/features/cms/components/cms-block-renderer';
import { formatDate } from '@/lib/date';
import { UI_STRINGS } from '@/lib/i18n/strings';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicPageBySlug(slug);
  if (!page) {
    return { title: 'Page Not Found' };
  }
  return {
    title: page.metaTitle ?? page.title,
    description: page.metaDescription ?? undefined,
    alternates: { canonical: `/pages/${encodeURIComponent(page.slug)}` },
    openGraph: {
      title: page.metaTitle ?? page.title,
      description: page.metaDescription ?? undefined,
      ...(page.ogImage ? { images: [{ url: page.ogImage }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: page.metaTitle ?? page.title,
      description: page.metaDescription ?? undefined,
    },
  };
}

export default async function CmsStaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublicPageBySlug(slug);

  if (!page) {
    notFound();
  }

  return (
    <article className="py-10 sm:py-14">
      <Container className="max-w-3xl">
        <Breadcrumbs
          items={[
            { label: UI_STRINGS.mobileNav.home, href: '/' },
            { label: page.title },
          ]}
        />

        <header className="mb-8 border-b border-border pb-6">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {page.title}
          </h1>
          {page.updatedAt ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Last updated {formatDate(page.updatedAt)}
            </p>
          ) : null}
        </header>

        <CmsBlockRenderer blocks={page.content} />
      </Container>
    </article>
  );
}
