'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CategoryNodeDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';

const MegaMenuPanel = dynamic(
  () => import('./mega-menu-panel').then((m) => m.MegaMenuPanel),
  { ssr: false }
);

export interface DesktopNavProps {
  categories: CategoryNodeDto[];
}

export function DesktopNav({ categories }: DesktopNavProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const visibleCategories = categories.slice(0, 7);
  const activeCategory = visibleCategories.find(
    (c) => c.id === activeId && c.children.length > 0
  );

  useEffect(() => {
    if (!activeId) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setActiveId(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeId]);

  return (
    <div
      ref={navRef}
      onMouseLeave={() => setActiveId(null)}
      className="hidden lg:flex lg:items-center"
    >
      <nav aria-label={UI_STRINGS.accessibility.primaryNavLabel}>
        <ul className="flex items-center gap-6">
          {visibleCategories.map((cat) => {
            const hasChildren = cat.children.length > 0;
            const isOpen = activeId === cat.id;

            if (!hasChildren) {
              return (
                <li key={cat.id}>
                  <Link
                    href={cat.href}
                    className="py-2 text-sm font-medium text-foreground/85 transition-colors hover:text-foreground"
                  >
                    {cat.name}
                  </Link>
                </li>
              );
            }

            return (
              <li
                key={cat.id}
                onMouseEnter={() => setActiveId(cat.id)}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onFocus={() => setActiveId(cat.id)}
                  onClick={() => setActiveId(isOpen ? null : cat.id)}
                  className="inline-flex cursor-pointer items-center gap-1 py-2 text-sm font-medium text-foreground/85 transition-colors hover:text-foreground"
                >
                  <span>{cat.name}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {activeCategory ? (
        <MegaMenuPanel category={activeCategory} onClose={() => setActiveId(null)} />
      ) : null}
    </div>
  );
}
