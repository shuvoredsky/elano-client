import { Star } from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { cn } from '@/lib/utils';

export interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function RatingStars({
  rating,
  reviewCount,
  size = 'sm',
  className,
}: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, Number.isFinite(rating) ? rating : 0));
  const fullStars = Math.round(clamped);
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <div
      className={cn('inline-flex items-center gap-1.5', className)}
      aria-label={UI_STRINGS.accessibility.ratingOutOfFive(clamped)}
    >
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            className={cn(
              iconSize,
              index <= fullStars
                ? 'fill-foreground text-foreground'
                : 'fill-transparent text-muted-foreground/40'
            )}
            strokeWidth={1.5}
          />
        ))}
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">
        {clamped.toFixed(1)}
        {typeof reviewCount === 'number' ? ` (${reviewCount})` : ''}
      </span>
    </div>
  );
}
