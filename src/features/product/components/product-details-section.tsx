import Link from 'next/link';
import type { ProductDetailDto } from '@/features/catalog/types';
import type { PublicPageNavDto } from '@/features/shell/types';
import { sanitizeHtml } from '@/lib/security';

export interface ProductDetailsSectionProps {
  product: ProductDetailDto;
  publicPages: PublicPageNavDto[];
}

export function ProductDetailsSection({
  product,
  publicPages,
}: ProductDetailsSectionProps) {
  const sanitizedDescription = product.description.trim()
    ? sanitizeHtml(product.description)
    : '';
  const specEntries = Object.entries(product.specifications);

  // Surface only real CMS policy pages if they exist in /public/pages
  const policyPages = publicPages.filter((p) =>
    /shipping|return|refund|exchange|care|size|privacy|terms/i.test(`${p.slug} ${p.title}`)
  );

  if (!sanitizedDescription && specEntries.length === 0 && policyPages.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Product details"
      className="mt-12 border-t border-border pt-10 sm:mt-16 sm:pt-12"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {sanitizedDescription ? (
          <div className={specEntries.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <h2 className="font-heading text-2xl font-medium text-foreground">Details</h2>
            <div
              className="prose prose-sm mt-4 max-w-none leading-relaxed text-muted-foreground [&_h3]:mt-5 [&_h3]:font-heading [&_h3]:text-lg [&_h3]:font-medium [&_h3]:text-foreground [&_li]:my-1 [&_p]:my-3 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
            />
          </div>
        ) : null}

        {specEntries.length > 0 ? (
          <div className={sanitizedDescription ? 'lg:col-span-5' : 'lg:col-span-12'}>
            <h2 className="font-heading text-2xl font-medium text-foreground">Specifications</h2>
            <dl className="mt-4 divide-y divide-border rounded-md border border-border bg-card">
              {specEntries.map(([key, value]) => (
                <div key={key} className="grid grid-cols-3 gap-3 px-4 py-3 text-sm">
                  <dt className="col-span-1 font-medium text-foreground capitalize">
                    {key.replace(/[_-]+/g, ' ')}
                  </dt>
                  <dd className="col-span-2 text-muted-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      {policyPages.length > 0 ? (
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-xs text-muted-foreground">
          <span className="font-medium tracking-wide text-foreground uppercase">
            Policies &amp; Info:
          </span>
          {policyPages.map((page) => (
            <Link
              key={page.slug}
              href={`/pages/${encodeURIComponent(page.slug)}`}
              className="underline underline-offset-4 transition-colors hover:text-foreground"
            >
              {page.title}
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}
