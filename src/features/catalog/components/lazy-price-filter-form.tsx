'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import type { PriceFilterFormProps } from './price-filter-form';

function PriceFilterSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <Skeleton className="h-4 w-32" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
      </div>
      <Skeleton className="h-8 w-full rounded-md" />
    </div>
  );
}

const DynamicPriceFilterForm = dynamic(
  () => import('./price-filter-form').then((m) => m.PriceFilterForm),
  {
    ssr: false,
    loading: () => <PriceFilterSkeleton />,
  }
);

export function LazyPriceFilterForm(props: PriceFilterFormProps) {
  return <DynamicPriceFilterForm {...props} />;
}
