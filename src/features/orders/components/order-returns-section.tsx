'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { z } from 'zod';
import { Form, FormError, FormTextarea, SubmitButton } from '@/components/form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { formatDateTime } from '@/lib/date';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { useMyReturns, useReturnReasons, useSubmitReturn } from '../hooks';
import { canRequestOrderReturn, getReturnStatusMeta } from '../parsers';
import type { OrderDto } from '../types';

const returnFormSchema = z.object({
  reasonId: z.string().optional(),
  customerNote: z.string().trim().max(500, 'Note cannot exceed 500 characters.'),
});

type ReturnFormValues = z.infer<typeof returnFormSchema>;

export interface OrderReturnsSectionProps {
  order: OrderDto;
}

export function OrderReturnsSection({ order }: OrderReturnsSectionProps) {
  const isEligible = canRequestOrderReturn(order);
  const { data: allReturns = [] } = useMyReturns();
  const orderReturns = allReturns.filter((r) => r.orderId === order.id);
  const { data: reasons = [] } = useReturnReasons(isEligible);
  const submitReturn = useSubmitReturn(order.id);

  const [showForm, setShowForm] = useState(false);
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const form = useZodForm(returnFormSchema, {
    defaultValues: {
      reasonId: '',
      customerNote: '',
    },
  });

  if (!isEligible && orderReturns.length === 0) {
    return null;
  }

  const toggleItem = (orderItemId: string, checked: boolean) => {
    setSelectionError(null);
    setSelectedQty((prev) => {
      const next = { ...prev };
      if (checked) {
        next[orderItemId] = 1;
      } else {
        delete next[orderItemId];
      }
      return next;
    });
  };

  const setItemQuantity = (orderItemId: string, qty: number) => {
    setSelectionError(null);
    setSelectedQty((prev) => ({ ...prev, [orderItemId]: qty }));
  };

  const handleSubmit = async (values: ReturnFormValues) => {
    const items = Object.entries(selectedQty)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, quantity]) => ({
        orderItemId,
        quantity,
        ...(values.reasonId ? { reasonId: values.reasonId } : {}),
      }));

    if (items.length === 0) {
      setSelectionError('Select at least one item to return.');
      return;
    }

    setSelectionError(null);
    form.clearFormError();
    try {
      await submitReturn.mutateAsync({
        items,
        ...(values.reasonId ? { reasonId: values.reasonId } : {}),
        ...(values.customerNote ? { customerNote: values.customerNote } : {}),
      });
      setSelectedQty({});
      form.reset();
      setShowForm(false);
    } catch (err) {
      form.applyServerErrors(err, { silentToast: true });
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(err), { id: 'diano:return-submit-err' });
    }
  };

  return (
    <section className="rounded-md border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-heading text-xl font-medium text-foreground">
          <RotateCcw className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span>Returns</span>
        </h3>
        {isEligible ? (
          <Button
            type="button"
            variant={showForm ? 'outline' : 'secondary'}
            size="sm"
            onClick={() => setShowForm((prev) => !prev)}
          >
            {showForm ? 'Close Return Form' : 'Request a Return'}
          </Button>
        ) : null}
      </div>

      {orderReturns.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {orderReturns.map((ret) => {
            const meta = getReturnStatusMeta(ret.status);
            return (
              <li
                key={ret.id}
                className="rounded-sm border border-border bg-surface/40 p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {ret.returnNumber}
                  </span>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Requested on {formatDateTime(ret.createdAt)} · {ret.items.length}{' '}
                  {ret.items.length === 1 ? 'item' : 'items'}
                </p>
                {ret.customerNote ? (
                  <p className="mt-1.5 text-xs text-foreground">Your note: {ret.customerNote}</p>
                ) : null}
                {ret.staffNote ? (
                  <p className="mt-1 text-xs text-muted-foreground">Store note: {ret.staffNote}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {isEligible && showForm ? (
        <div className="mt-5 border-t border-border pt-5">
          <Form form={form} onSubmit={handleSubmit} className="space-y-4">
            <FormError message={form.formError} />

            <fieldset className="space-y-2.5">
              <legend className="text-xs font-medium text-foreground">
                Select items to return
              </legend>
              {order.items.map((item) => {
                const checked = Boolean(selectedQty[item.id]);
                const qty = selectedQty[item.id] ?? 1;
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border p-3"
                  >
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => toggleItem(item.id, e.target.checked)}
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                      <span>
                        {item.productName}{' '}
                        <span className="text-xs text-muted-foreground">
                          (ordered: {item.quantity})
                        </span>
                      </span>
                    </label>
                    {checked && item.quantity > 1 ? (
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Qty</span>
                        <select
                          value={qty}
                          onChange={(e) => setItemQuantity(item.id, Number(e.target.value))}
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
                        >
                          {Array.from({ length: item.quantity }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                  </div>
                );
              })}
              {selectionError ? (
                <p role="alert" className="text-xs font-medium text-destructive dark:text-red-300">
                  {selectionError}
                </p>
              ) : null}
            </fieldset>

            {reasons.length > 0 ? (
              <div className="space-y-1.5">
                <label htmlFor="return-reason-select" className="block text-xs font-medium text-foreground">
                  Return Reason
                </label>
                <select
                  id="return-reason-select"
                  {...form.register('reasonId')}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                >
                  <option value="">Select a reason (optional)</option>
                  {reasons.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <FormTextarea<ReturnFormValues>
              name="customerNote"
              label="Additional Details (optional)"
              placeholder="Describe the issue with the item(s)..."
              maxLength={500}
            />

            <SubmitButton pending={submitReturn.isPending} pendingLabel="Submitting return...">
              Submit Return Request
            </SubmitButton>
          </Form>
        </div>
      ) : null}
    </section>
  );
}
