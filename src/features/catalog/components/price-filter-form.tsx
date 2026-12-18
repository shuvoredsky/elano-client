'use client';

import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Form, FormInput, SubmitButton } from '@/components/form';
import { Button } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { compareMoneyStrings } from '@/lib/money';
import type { CatalogFilterState } from '../types';
import { serializeCatalogUrl } from '../url-state';

const MONEY_PATTERN = /^(?:\d+(?:\.\d{1,2})?)?$/;

const priceFilterSchema = z
  .object({
    minPrice: z
      .string()
      .trim()
      .refine((v) => MONEY_PATTERN.test(v), 'Enter a valid non-negative price (e.g. 500)'),
    maxPrice: z
      .string()
      .trim()
      .refine((v) => MONEY_PATTERN.test(v), 'Enter a valid non-negative price (e.g. 5000)'),
  })
  .superRefine((data, ctx) => {
    if (
      data.minPrice &&
      data.maxPrice &&
      compareMoneyStrings(data.minPrice, data.maxPrice) > 0
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxPrice'],
        message: 'Max price must be greater than or equal to min price.',
      });
    }
  });

type PriceFilterValues = z.infer<typeof priceFilterSchema>;

export interface PriceFilterFormProps {
  basePath: string;
  state: CatalogFilterState;
  onApplied?: () => void;
}

export function PriceFilterForm({ basePath, state, onApplied }: PriceFilterFormProps) {
  const router = useRouter();
  const form = useZodForm(priceFilterSchema, {
    defaultValues: {
      minPrice: state.minPrice ?? '',
      maxPrice: state.maxPrice ?? '',
    },
  });

  const handleSubmit = (values: PriceFilterValues) => {
    const nextUrl = serializeCatalogUrl(basePath, {
      ...state,
      minPrice: values.minPrice || undefined,
      maxPrice: values.maxPrice || undefined,
      page: 1,
    });
    router.push(nextUrl);
    onApplied?.();
  };

  const handleClear = () => {
    form.reset({ minPrice: '', maxPrice: '' });
    const nextUrl = serializeCatalogUrl(basePath, {
      ...state,
      minPrice: undefined,
      maxPrice: undefined,
      page: 1,
    });
    router.push(nextUrl);
    onApplied?.();
  };

  const hasValues = Boolean(state.minPrice || state.maxPrice);

  return (
    <section aria-label={UI_STRINGS.catalog.priceRangeHeading} className="space-y-3">
      <h3 className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
        {UI_STRINGS.catalog.priceRangeHeading}
      </h3>
      <Form form={form} onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <FormInput<PriceFilterValues>
            name="minPrice"
            label={UI_STRINGS.catalog.minPriceLabel}
            inputMode="decimal"
            placeholder="0"
            autoComplete="off"
          />
          <FormInput<PriceFilterValues>
            name="maxPrice"
            label={UI_STRINGS.catalog.maxPriceLabel}
            inputMode="decimal"
            placeholder="10000"
            autoComplete="off"
          />
        </div>
        <div className="flex items-center gap-2">
          <SubmitButton size="sm" className="flex-1">
            {UI_STRINGS.catalog.apply}
          </SubmitButton>
          {hasValues ? (
            <Button type="button" variant="outline" size="sm" onClick={handleClear}>
              {UI_STRINGS.catalog.reset}
            </Button>
          ) : null}
        </div>
      </Form>
    </section>
  );
}
