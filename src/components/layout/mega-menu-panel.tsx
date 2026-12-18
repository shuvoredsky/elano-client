'use client';

import Link from 'next/link';
import type { CategoryNodeDto } from '@/features/shell/types';
import { Container } from '@/components/common/container';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface MegaMenuPanelProps {
  category: CategoryNodeDto;
  onClose: () => void;
}

export function MegaMenuPanel({ category, onClose }: MegaMenuPanelProps) {
  return (
    <div
      role="region"
      aria-label={`${category.name} categories`}
      className="absolute inset-x-0 top-full z-40 border-b border-border bg-card shadow-[var(--shadow-md)]"
    >
      <Container className="py-8">
        <div className="mb-5 flex items-baseline justify-between border-b border-border pb-3">
          <Link
            href={category.href}
            onClick={onClose}
            className="font-serif text-xl font-medium text-foreground hover:underline"
          >
            {category.name}
          </Link>
          <Link
            href={category.href}
            onClick={onClose}
            className="text-xs font-medium tracking-wide text-muted-foreground uppercase hover:text-foreground"
          >
            {UI_STRINGS.common.viewAll} →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {category.children.map((child) => (
            <div key={child.id} className="space-y-2.5">
              <Link
                href={child.href}
                onClick={onClose}
                className="block text-sm font-semibold text-foreground hover:underline"
              >
                {child.name}
              </Link>
              {child.children.length > 0 ? (
                <ul className="space-y-1.5">
                  {child.children.map((leaf) => (
                    <li key={leaf.id}>
                      <Link
                        href={leaf.href}
                        onClick={onClose}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {leaf.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
