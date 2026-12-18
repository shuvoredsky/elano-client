'use client';

import Link from 'next/link';
import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import type { CategoryNodeDto } from '@/features/shell/types';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface MobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeName: string;
  categories: CategoryNodeDto[];
}

function CategoryAccordionItem({
  node,
  onNavigate,
}: {
  node: CategoryNodeDto;
  onNavigate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = node.children.length > 0;

  return (
    <div className="border-b border-border/60 last:border-b-0">
      <div className="flex items-center justify-between">
        <Link
          href={node.href}
          onClick={onNavigate}
          className="flex min-h-[44px] flex-1 items-center text-sm font-medium text-foreground"
        >
          {node.name}
        </Link>
        {hasChildren ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={`Toggle ${node.name}`}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>

      {hasChildren && expanded ? (
        <div className="mb-2 ml-3 border-l border-border pl-3">
          {node.children.map((child) => (
            <CategoryAccordionItem key={child.id} node={child} onNavigate={onNavigate} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function MobileDrawer({
  open,
  onOpenChange,
  storeName,
  categories,
}: MobileDrawerProps) {
  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex w-[86vw] max-w-sm flex-col bg-background p-0">
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <SheetTitle className="font-serif text-xl tracking-[0.14em] uppercase">
            {storeName}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <form action="/search" method="GET" role="search" onSubmit={close} className="mb-5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                placeholder={UI_STRINGS.header.searchPlaceholder}
                aria-label={UI_STRINGS.accessibility.searchLabel}
                className="h-11 w-full rounded-md border border-input bg-card pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </form>

          <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {UI_STRINGS.header.categoriesTitle}
          </p>

          <div>
            {categories.map((cat) => (
              <CategoryAccordionItem key={cat.id} node={cat} onNavigate={close} />
            ))}
          </div>

          <Separator className="my-5" />

          <div className="flex flex-col gap-1">
            <Link
              href="/account"
              onClick={close}
              className="flex min-h-[44px] items-center text-sm font-medium text-foreground"
            >
              {UI_STRINGS.header.myAccount}
            </Link>
            <Link
              href="/account/wishlist"
              onClick={close}
              className="flex min-h-[44px] items-center text-sm font-medium text-foreground"
            >
              {UI_STRINGS.header.wishlist}
            </Link>
            <Link
              href="/track-order"
              onClick={close}
              className="flex min-h-[44px] items-center text-sm font-medium text-foreground"
            >
              {UI_STRINGS.utilityBar.trackOrder}
            </Link>
            <Link
              href="/login"
              onClick={close}
              className="flex min-h-[44px] items-center text-sm font-medium text-muted-foreground"
            >
              {UI_STRINGS.header.signIn}
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
