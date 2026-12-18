'use client';

import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { QueryErrorState } from '@/components/common/query-error-state';
import { RatingStars } from '@/components/common/rating-stars';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ReviewsPageDto } from '@/features/catalog/types';
import { formatDate } from '@/lib/date';
import { ReviewForm } from './review-form';

export interface ReviewsSectionProps {
  slug: string;
  initialData: ReviewsPageDto;
}

const STAR_LEVELS = ['5', '4', '3', '2', '1'] as const;

export function ReviewsSection({ slug, initialData }: ReviewsSectionProps) {
  const [data, setData] = useState<ReviewsPageDto>(initialData);
  const [loadingPage, setLoadingPage] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadPage = async (page: number) => {
    setLoadingPage(true);
    setFetchError(null);
    try {
      const res = await fetch(
        `/api/proxy/products/${encodeURIComponent(slug)}/reviews?page=${page}&limit=${data.meta.limit}`,
        { credentials: 'same-origin' }
      );
      if (!res.ok) {
        throw new Error('Could not load reviews.');
      }
      const json = (await res.json()) as { data?: ReviewsPageDto };
      if (json.data) {
        setData(json.data);
      }
    } catch {
      setFetchError('We could not load reviews right now. Please try again.');
    } finally {
      setLoadingPage(false);
    }
  };

  const { summary, items, meta } = data;

  return (
    <section
      id="reviews"
      aria-label="Customer Reviews"
      className="mt-14 border-t border-border pt-10 sm:mt-16 sm:pt-12"
    >
      <h2 className="font-heading text-2xl font-medium text-foreground sm:text-3xl">
        Customer Reviews
      </h2>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Summary + Write Form */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-md border border-border bg-surface/40 p-5">
            <div className="flex items-baseline gap-3">
              <span className="font-heading text-4xl font-medium text-foreground tabular-nums">
                {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : '0.0'}
              </span>
              <div>
                <RatingStars rating={summary.averageRating} size="md" />
                <p className="mt-1 text-xs text-muted-foreground">
                  Based on {summary.totalReviews}{' '}
                  {summary.totalReviews === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {STAR_LEVELS.map((star) => {
                const count = summary.distribution[star] ?? 0;
                const pct =
                  summary.totalReviews > 0 ? Math.round((count / summary.totalReviews) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-10 shrink-0 text-muted-foreground">{star} star</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <ReviewForm slug={slug} onSubmitted={() => void loadPage(1)} />
        </div>

        {/* Reviews List */}
        <div className="lg:col-span-7">
          {fetchError ? (
            <QueryErrorState
              message={fetchError}
              onRetry={() => void loadPage(meta.page)}
            />
          ) : items.length === 0 ? (
            <div className="rounded-md border border-border bg-surface/30 px-6 py-12 text-center">
              <p className="font-heading text-lg font-medium text-foreground">No reviews yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Be the first to share your thoughts on this piece.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-border">
                {items.map((review) => (
                  <li key={review.id} className="py-5 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {review.authorName}
                        </span>
                        {review.isVerifiedPurchase ? (
                          <Badge variant="secondary" className="gap-1 text-[11px]">
                            <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                            Verified Purchase
                          </Badge>
                        ) : null}
                      </div>
                      <time
                        dateTime={review.createdAt}
                        className="text-xs text-muted-foreground"
                      >
                        {formatDate(review.createdAt)}
                      </time>
                    </div>

                    <div className="mt-2">
                      <RatingStars rating={review.rating} />
                    </div>

                    {review.title ? (
                      <h4 className="mt-2 text-sm font-semibold text-foreground">
                        {review.title}
                      </h4>
                    ) : null}

                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                      {review.comment}
                    </p>
                  </li>
                ))}
              </ul>

              {meta.totalPages > 1 ? (
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loadingPage || meta.page <= 1}
                    onClick={() => void loadPage(meta.page - 1)}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    Previous
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loadingPage || meta.page >= meta.totalPages}
                    onClick={() => void loadPage(meta.page + 1)}
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
