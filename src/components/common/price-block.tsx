import { compareMoneyStrings, formatBDT, isZeroMoney } from '@/lib/money';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { cn } from '@/lib/utils';

export interface PriceBlockProps {
  /** Server-provided Decimal string (e.g. "1250.00"). */
  price: string;
  /** Optional server-provided compare-at Decimal string. */
  compareAtPrice?: string | null;
  /** Optional server-provided discount label (never computed via client float math). */
  discountLabel?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-2xl',
} as const;

export function PriceBlock({
  price,
  compareAtPrice,
  discountLabel,
  size = 'md',
  className,
}: PriceBlockProps) {
  const hasCompareAt =
    Boolean(compareAtPrice) &&
    !isZeroMoney(compareAtPrice) &&
    compareMoneyStrings(compareAtPrice as string, price) === 1;

  return (
    <div className={cn('inline-flex flex-wrap items-baseline gap-2 tabular-nums', className)}>
      <span className={cn('font-semibold text-foreground', SIZE_CLASSES[size])}>
        {formatBDT(price)}
      </span>
      {hasCompareAt ? (
        <span className="text-xs text-muted-foreground line-through sm:text-sm">
          {formatBDT(compareAtPrice)}
        </span>
      ) : null}
      {hasCompareAt ? (
        <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
          {discountLabel || UI_STRINGS.common.saleBadge}
        </span>
      ) : null}
    </div>
  );
}
