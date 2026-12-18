'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { Form, FormError, FormInput, FormTextarea, SubmitButton } from '@/components/form';
import { buttonVariants } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { getAccessToken } from '@/lib/api/token-store';
import { notify } from '@/lib/notify';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/utils';
import { createReviewSchema, type CreateReviewValues } from '../review-schema';

export interface ReviewFormProps {
  slug: string;
  onSubmitted?: () => void;
}

export function ReviewForm({ slug, onSubmitted }: ReviewFormProps) {
  const authStatus = useAuthStore((s) => s.status);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const form = useZodForm(createReviewSchema, {
    defaultValues: {
      rating: 0,
      title: '',
      comment: '',
    },
  });

  const currentRating = form.watch('rating');
  const ratingError = form.formState.errors.rating?.message;

  if (authStatus !== 'authenticated') {
    const returnTo = encodeURIComponent(`/products/${slug}#reviews`);
    return (
      <div className="rounded-md border border-border bg-surface/50 p-5">
        <h3 className="font-heading text-lg font-medium text-foreground">Write a Review</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in to share your experience with this product.
        </p>
        <Link
          href={`/login?returnTo=${returnTo}`}
          className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-4' })}
        >
          Sign in to review
        </Link>
      </div>
    );
  }

  const handleSubmit = async (values: CreateReviewValues) => {
    setFormError(null);
    const token = getAccessToken();

    try {
      const res = await fetch(`/api/proxy/products/${encodeURIComponent(slug)}/reviews`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rating: values.rating,
          ...(values.title ? { title: values.title } : {}),
          comment: values.comment,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        message?: string;
        errors?: unknown;
      } | null;

      if (!res.ok) {
        if (res.status === 409) {
          const msg = body?.message || 'You have already submitted a review for this product.';
          setFormError(msg);
          notify.error(msg, { id: `review-submit-${slug}` });
          return;
        }
        if (res.status === 403) {
          const msg =
            body?.message || 'You are not eligible to review this product at this time.';
          setFormError(msg);
          notify.error(msg, { id: `review-submit-${slug}` });
          return;
        }
        form.applyServerErrors(body);
        return;
      }

      form.reset({ rating: 0, title: '', comment: '' });
      setSubmittedNotice(true);
      notify.success('Thank you! Your review was submitted and will appear once approved.', {
        id: `review-submit-${slug}`,
      });
      onSubmitted?.();
    } catch {
      const msg = 'Network error. Please check your connection and try again.';
      setFormError(msg);
      notify.error(msg, { id: `review-submit-${slug}` });
    }
  };

  const handleRatingKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      form.setValue('rating', Math.min(5, (currentRating || 0) + 1), { shouldValidate: true });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      form.setValue('rating', Math.max(1, (currentRating || 2) - 1), { shouldValidate: true });
    }
  };

  return (
    <div className="rounded-md border border-border bg-card p-5">
      <h3 className="font-heading text-lg font-medium text-foreground">Write a Review</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Reviews are published after moderation.
      </p>

      {submittedNotice ? (
        <div
          role="status"
          className="mt-4 rounded-md border border-border bg-surface px-4 py-3 text-sm text-foreground"
        >
          Thank you! Your review has been received and is pending approval.
        </div>
      ) : null}

      <Form form={form} onSubmit={handleSubmit} className="mt-4 space-y-4">
        <FormError message={formError ?? form.formError} />

        <div className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Rating
            <span className="ml-0.5 text-destructive" aria-hidden="true">
              *
            </span>
          </span>
          <div
            role="radiogroup"
            aria-label="Star rating"
            onKeyDown={handleRatingKeyDown}
            className="flex items-center gap-1"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const selected = currentRating >= star;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={currentRating === star}
                  aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                  onClick={() => form.setValue('rating', star, { shouldValidate: true })}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-surface"
                >
                  <Star
                    className={cn(
                      'h-5 w-5',
                      selected
                        ? 'fill-foreground text-foreground'
                        : 'fill-transparent text-muted-foreground/50'
                    )}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          {ratingError ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {String(ratingError)}
            </p>
          ) : null}
        </div>

        <FormInput<CreateReviewValues>
          name="title"
          label="Headline (optional)"
          placeholder="Summarize your experience"
          maxLength={150}
        />

        <FormTextarea<CreateReviewValues>
          name="comment"
          label="Your Review"
          required
          placeholder="Share details about fit, fabric, and overall quality."
          maxLength={2000}
        />

        <SubmitButton pendingLabel="Submitting...">Submit Review</SubmitButton>
      </Form>
    </div>
  );
}
