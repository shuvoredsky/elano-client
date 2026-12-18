'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import type { CategoryNodeDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';
import type { CatalogFilterState } from '../types';
import { CategoryFilter } from './category-filter';
import { PriceFilterForm } from './price-filter-form';

export interface MobileFilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  basePath: string;
  state: CatalogFilterState;
  categories: CategoryNodeDto[];
  activeCategorySlug?: string;
}

export function MobileFilterSheet({
  open,
  onOpenChange,
  basePath,
  state,
  categories,
  activeCategorySlug,
}: MobileFilterSheetProps) {
  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[300px] overflow-y-auto sm:w-[340px]">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl font-medium">
            {UI_STRINGS.catalog.filters}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Filter products by category and price range.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-6 pb-8">
          <PriceFilterForm basePath={basePath} state={state} onApplied={close} />
          {categories.length > 0 ? (
            <>
              <Separator />
              <CategoryFilter
                categories={categories}
                activeSlug={activeCategorySlug}
                onSelect={close}
              />
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
