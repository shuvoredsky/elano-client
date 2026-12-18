'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import type { ReviewsPageDto } from '@/features/catalog/types';

const DynamicReviewsSection = dynamic(
  () => import('./reviews-section').then((m) => m.ReviewsSection),
  {
    ssr: false,
    loading: () => (
      <section className="mt-14 border-t border-border pt-10" aria-label="Loading reviews">
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Skeleton className="h-56 rounded-md lg:col-span-5" />
          <Skeleton className="h-56 rounded-md lg:col-span-7" />
        </div>
      </section>
    ),
  }
);

export function LazyReviewsSection({
  slug,
  initialData,
}: {
  slug: string;
  initialData: ReviewsPageDto;
}) {
  return <DynamicReviewsSection slug={slug} initialData={initialData} />;
}
