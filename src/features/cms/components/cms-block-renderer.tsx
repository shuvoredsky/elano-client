import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { sanitizeHtml, safeHref, safeImageSrc } from '@/lib/security';
import type { CmsBlock } from '../types';

export interface CmsBlockRendererProps {
  blocks: CmsBlock[];
}

function renderHeading(level: unknown, text: unknown, key: string) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const lvl = typeof level === 'number' && level >= 1 && level <= 6 ? level : 2;
  const cls =
    lvl <= 2
      ? 'font-heading text-2xl font-medium tracking-tight text-foreground sm:text-3xl pt-4'
      : lvl === 3
        ? 'font-heading text-xl font-medium text-foreground pt-3'
        : 'font-sans text-base font-semibold text-foreground pt-2';

  switch (lvl) {
    case 1:
      return (
        <h2 key={key} className={cls}>
          {text}
        </h2>
      );
    case 2:
      return (
        <h2 key={key} className={cls}>
          {text}
        </h2>
      );
    case 3:
      return (
        <h3 key={key} className={cls}>
          {text}
        </h3>
      );
    case 4:
      return (
        <h4 key={key} className={cls}>
          {text}
        </h4>
      );
    case 5:
      return (
        <h5 key={key} className={cls}>
          {text}
        </h5>
      );
    default:
      return (
        <h6 key={key} className={cls}>
          {text}
        </h6>
      );
  }
}

/**
 * Pure Server Component block renderer for Admin CMS pages (Decision 10).
 * - Sanitizes all richText HTML via isomorphic-dompurify.
 * - Validates image & CTA URLs.
 * - Skips unknown block types safely without crashing.
 */
export function CmsBlockRenderer({ blocks }: CmsBlockRendererProps) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;

        switch (block.type) {
          case 'heading':
            return renderHeading(block.level, block.text, key);

          case 'richText': {
            if (typeof block.html !== 'string' || !block.html.trim()) return null;
            const clean = sanitizeHtml(block.html);
            if (!clean) return null;
            return (
              <div
                key={key}
                className="space-y-4 text-base leading-relaxed text-foreground/90 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:font-heading [&_h2]:text-2xl [&_h3]:font-heading [&_h3]:text-xl [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
                dangerouslySetInnerHTML={{ __html: clean }}
              />
            );
          }

          case 'image': {
            const rawUrl = typeof block.url === 'string' ? block.url : '';
            const safeSrc = safeImageSrc(rawUrl);
            if (!safeSrc) return null;
            const alt = typeof block.altText === 'string' ? block.altText : '';
            const caption = typeof block.caption === 'string' ? block.caption : null;
            return (
              <figure key={key} className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={safeSrc}
                  alt={alt}
                  loading="lazy"
                  className="w-full rounded-md border border-border object-cover"
                />
                {caption ? (
                  <figcaption className="text-center text-xs text-muted-foreground">
                    {caption}
                  </figcaption>
                ) : null}
              </figure>
            );
          }

          case 'list': {
            const items = Array.isArray(block.items)
              ? block.items.filter((i): i is string => typeof i === 'string' && i.trim().length > 0)
              : [];
            if (items.length === 0) return null;
            const ListTag = block.ordered === true ? 'ol' : 'ul';
            return (
              <ListTag
                key={key}
                className={`space-y-2 pl-6 text-base leading-relaxed text-foreground/90 ${
                  block.ordered === true ? 'list-decimal' : 'list-disc'
                }`}
              >
                {items.map((item, i) => (
                  <li key={`${key}-item-${i}`}>{item}</li>
                ))}
              </ListTag>
            );
          }

          case 'faq': {
            const items = Array.isArray(block.items)
              ? block.items.filter(
                  (i): i is { question: string; answer: string } =>
                    Boolean(
                      i &&
                        typeof i === 'object' &&
                        typeof (i as { question?: unknown }).question === 'string' &&
                        typeof (i as { answer?: unknown }).answer === 'string'
                    )
                )
              : [];
            if (items.length === 0) return null;
            return (
              <div key={key} className="divide-y divide-border rounded-md border border-border bg-card">
                {items.map((faq, i) => (
                  <details key={`${key}-faq-${i}`} className="group p-4 sm:p-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-foreground">
                      <span>{faq.question}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            );
          }

          case 'cta': {
            if (
              typeof block.title !== 'string' ||
              typeof block.buttonText !== 'string' ||
              typeof block.buttonUrl !== 'string'
            ) {
              return null;
            }
            const href = safeHref(block.buttonUrl, '/products');
            const isExternal = href.startsWith('http://') || href.startsWith('https://');
            return (
              <div
                key={key}
                className="rounded-md border border-border bg-surface/60 p-6 text-center sm:p-8"
              >
                <h2 className="font-heading text-2xl font-medium text-foreground">{block.title}</h2>
                {typeof block.subtitle === 'string' && block.subtitle.trim() ? (
                  <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
                    {block.subtitle}
                  </p>
                ) : null}
                <div className="mt-5">
                  {isExternal ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: 'default' })}
                    >
                      {block.buttonText}
                    </a>
                  ) : (
                    <Link href={href} className={buttonVariants({ variant: 'default' })}>
                      {block.buttonText}
                    </Link>
                  )}
                </div>
              </div>
            );
          }

          // Unknown or unsupported block types (including banner-ref) are skipped safely
          default:
            return null;
        }
      })}
    </div>
  );
}
