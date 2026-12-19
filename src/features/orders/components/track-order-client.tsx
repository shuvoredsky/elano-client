'use client';

import { useState } from 'react';
import { Clock, MapPin, Package, Search } from 'lucide-react';
import { z } from 'zod';
import { Form, FormInput, SubmitButton } from '@/components/form';
import { Badge } from '@/components/ui/badge';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/lib/api/api-error-class';
import { formatDateTime } from '@/lib/date';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { formatBDT } from '@/lib/money';
import { trackOrderRequest } from '../api';
import { getOrderStatusMeta } from '../parsers';
import type { OrderTrackResultDto } from '../types';

const BD_TRACK_PHONE_REGEX = /^(?:\+?8801|01)[3-9]\d{8}$/;

const trackOrderFormSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(5, 'Enter a valid order number (e.g. DN-261219-00001).')
    .max(40, 'Order number is too long.'),
  phone: z
    .string()
    .trim()
    .regex(BD_TRACK_PHONE_REGEX, 'Enter a valid Bangladeshi mobile number (01XXXXXXXXX).'),
});

type TrackOrderFormValues = z.infer<typeof trackOrderFormSchema>;

const NEUTRAL_NOT_FOUND_MESSAGE =
  'We could not find an order matching that order number and phone number. Please check your details and try again.';

function extractRetrySeconds(err: ApiError): number | null {
  const details = err.details as { retryAfter?: string } | null;
  if (!details?.retryAfter) return null;
  const n = Number(details.retryAfter);
  return Number.isFinite(n) && n > 0 ? Math.ceil(n) : null;
}

export function TrackOrderClient() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<OrderTrackResultDto | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [rateLimitSeconds, setRateLimitSeconds] = useState<number | null>(null);

  const form = useZodForm(trackOrderFormSchema, {
    defaultValues: {
      orderNumber: '',
      phone: '',
    },
  });

  const handleSubmit = async (values: TrackOrderFormValues) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorBanner(null);
    setRateLimitSeconds(null);
    setResult(null);

    try {
      const tracked = await trackOrderRequest({
        orderNumber: values.orderNumber.toUpperCase(),
        phone: values.phone,
      });
      setResult(tracked);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) {
          // Neutral message prevents order number / phone enumeration
          setErrorBanner(NEUTRAL_NOT_FOUND_MESSAGE);
          return;
        }
        if (err.status === 429) {
          const secs = extractRetrySeconds(err);
          setRateLimitSeconds(secs);
          setErrorBanner(
            secs
              ? `Too many tracking attempts. Please wait about ${secs} seconds and try again.`
              : 'Too many tracking attempts. Please wait a moment and try again.'
          );
          return;
        }
      }
      setErrorBanner(mapApiErrorToUserMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusMeta = result ? getOrderStatusMeta(result.status) : null;

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div className="rounded-md border border-border bg-card p-6 sm:p-8">
        <Form form={form} onSubmit={handleSubmit} className="space-y-5">
          <FormInput<TrackOrderFormValues>
            name="orderNumber"
            label="Order Number"
            placeholder="e.g. DN-261219-00001"
            autoComplete="off"
            required
          />

          <FormInput<TrackOrderFormValues>
            name="phone"
            label="Phone Number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="017XXXXXXXX"
            required
          />

          {errorBanner ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive dark:text-red-300"
            >
              <p className="font-medium">{errorBanner}</p>
              {rateLimitSeconds ? (
                <p className="mt-1 text-xs opacity-90">
                  Rate limit resets in ~{rateLimitSeconds}s.
                </p>
              ) : null}
            </div>
          ) : null}

          <SubmitButton
            size="lg"
            pending={isSubmitting}
            pendingLabel="Checking order status..."
            className="w-full"
          >
            <Search className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Track Order</span>
          </SubmitButton>
        </Form>
      </div>

      {result && statusMeta ? (
        <section
          aria-live="polite"
          className="rounded-md border border-border bg-card p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="font-mono text-lg font-semibold text-foreground">
                {result.orderNumber}
              </h2>
            </div>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Placed On</span>
              </dt>
              <dd className="mt-1 font-medium text-foreground">
                {formatDateTime(result.placedAt)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Delivery District</span>
              </dt>
              <dd className="mt-1 font-medium text-foreground">
                {result.shippingDistrict || 'Bangladesh'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Items</dt>
              <dd className="mt-1 font-medium text-foreground">
                {result.itemCount} {result.itemCount === 1 ? 'item' : 'items'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Order Total</dt>
              <dd className="mt-1 font-semibold text-foreground tabular-nums">
                {formatBDT(result.totalAmount)}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
