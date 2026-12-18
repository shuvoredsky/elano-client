import Link from 'next/link';
import type { CategoryNodeDto } from '@/features/shell/types';
import { Container } from '@/components/common/container';
import { SafeImage } from '@/components/common/safe-image';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface CategoryStripProps {
  categories: CategoryNodeDto[];
}

/**
 * Circular category strip (Decision 2: top-level depth === 1 categories, max 8).
 * Horizontally scrollable with scroll-snap on mobile; centered grid on desktop.
 */
export function CategoryStrip({ categories }: CategoryStripProps) {
  const topLevel = categories.filter((c) => c.depth === 1).slice(0, 8);
  if (topLevel.length === 0) return null;

  return (
    <section aria-label={UI_STRINGS.home.shopByCategory} className="border-b border-border py-10 sm:py-12">
      <Container>
        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 lg:flex lg:flex-wrap lg:justify-center lg:gap-8">
          {topLevel.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className="group flex shrink-0 snap-start flex-col items-center gap-2.5 text-center"
            >
              <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-border bg-surface transition-transform duration-300 group-hover:scale-105 sm:h-24 sm:w-24">
                {cat.image ? (
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                    fallbackText={cat.name.slice(0, 1).toUpperCase()}
                    fallbackClassName="font-serif text-2xl font-medium text-foreground/80"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl font-medium text-foreground/80 uppercase"
                  >
                    {cat.name.slice(0, 1)}
                  </span>
                )}
              </div>
              <span className="max-w-[92px] truncate text-xs font-medium text-foreground/90 capitalize group-hover:text-foreground sm:text-sm">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
