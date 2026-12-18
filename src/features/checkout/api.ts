import { ApiError, type ApiFieldError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import {
  parseCheckoutSession,
  parsePaymentInitiate,
  parsePaymentStatus,
  parsePlacedOrder,
  parseShippingMethods,
} from './schemas';
import type {
  CheckoutSessionDto,
  CouponApplyResultDto,
  PaymentInitiateResultDto,
  PaymentProvider,
  PaymentStatusDto,
  PlacedOrderDto,
  ShippingMethodOptionDto,
} from './types';

interface ApiEnvelope {
  success?: boolean;
  data?: unknown;
  message?: string;
  code?: string;
  errors?: unknown;
}

function parseFieldErrors(raw: unknown): ApiFieldError[] {
  if (!Array.isArray(raw)) return [];
  const out: ApiFieldError[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      if (typeof rec.message === 'string') {
        out.push({
          field:
            typeof rec.field === 'string'
              ? rec.field
              : typeof rec.path === 'string'
                ? rec.path
                : undefined,
          message: rec.message,
        });
      }
    }
  }
  return out;
}

async function checkoutProxyRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`/api/proxy${path}`, {
      credentials: 'include',
      ...init,
      headers,
    });
  } catch {
    throw new ApiError({
      status: 0,
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
  }

  const json = (await res.json().catch(() => null)) as ApiEnvelope | null;

  if (!res.ok) {
    throw new ApiError({
      status: res.status,
      message: json?.message || 'Request failed',
      code: json?.code,
      fieldErrors: parseFieldErrors(json?.errors),
      details: json?.errors ?? json,
    });
  }

  return json?.data as T;
}

export async function createCheckoutSession(): Promise<CheckoutSessionDto> {
  const data = await checkoutProxyRequest<unknown>('/checkout/sessions', {
    method: 'POST',
    body: '{}',
  });
  const parsed = parseCheckoutSession(data);
  if (!parsed) {
    throw new ApiError({ status: 500, message: 'Unexpected checkout session response.' });
  }
  return parsed;
}

export async function fetchCheckoutSession(sessionId: string): Promise<CheckoutSessionDto> {
  const data = await checkoutProxyRequest<unknown>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}`,
    { method: 'GET' }
  );
  const parsed = parseCheckoutSession(data);
  if (!parsed) {
    throw new ApiError({ status: 500, message: 'Unexpected checkout session response.' });
  }
  return parsed;
}

export async function updateCheckoutCustomerInfo(
  sessionId: string,
  input: { name: string; phone: string; email?: string; consentForRecovery?: boolean }
): Promise<CheckoutSessionDto> {
  const data = await checkoutProxyRequest<unknown>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}/customer-info`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        name: input.name,
        phone: input.phone,
        email: input.email ?? '',
        consentForRecovery: Boolean(input.consentForRecovery),
      }),
    }
  );
  const parsed = parseCheckoutSession(data);
  if (!parsed) throw new ApiError({ status: 500, message: 'Invalid checkout session response.' });
  return parsed;
}

export async function updateCheckoutShippingInfo(
  sessionId: string,
  input: { address: string; district: string; area: string }
): Promise<CheckoutSessionDto> {
  const data = await checkoutProxyRequest<unknown>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}/shipping-info`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    }
  );
  const parsed = parseCheckoutSession(data);
  if (!parsed) throw new ApiError({ status: 500, message: 'Invalid checkout session response.' });
  return parsed;
}

export async function updateCheckoutDeliveryMethod(
  sessionId: string,
  code: string
): Promise<CheckoutSessionDto> {
  const data = await checkoutProxyRequest<unknown>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}/delivery-method`,
    {
      method: 'PATCH',
      body: JSON.stringify({ code }),
    }
  );
  const parsed = parseCheckoutSession(data);
  if (!parsed) throw new ApiError({ status: 500, message: 'Invalid checkout session response.' });
  return parsed;
}

export async function updateCheckoutPaymentMethod(
  sessionId: string,
  provider: PaymentProvider
): Promise<CheckoutSessionDto> {
  const data = await checkoutProxyRequest<unknown>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}/payment-method`,
    {
      method: 'PATCH',
      body: JSON.stringify({ provider }),
    }
  );
  const parsed = parseCheckoutSession(data);
  if (!parsed) throw new ApiError({ status: 500, message: 'Invalid checkout session response.' });
  return parsed;
}

export async function fetchShippingMethods(params: {
  district?: string;
  subtotal?: string;
}): Promise<ShippingMethodOptionDto[]> {
  const qs = new URLSearchParams();
  if (params.district?.trim()) qs.set('district', params.district.trim());
  if (params.subtotal?.trim()) qs.set('subtotal', params.subtotal.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await checkoutProxyRequest<unknown>(`/shipping/methods${suffix}`, {
    method: 'GET',
  });
  return parseShippingMethods(data);
}

export async function applyCheckoutCoupon(
  sessionId: string,
  code: string
): Promise<CouponApplyResultDto> {
  const data = await checkoutProxyRequest<Record<string, unknown> | null>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}/coupon`,
    {
      method: 'POST',
      body: JSON.stringify({ code: code.trim() }),
    }
  );
  return {
    couponCode: typeof data?.couponCode === 'string' ? data.couponCode : code.trim().toUpperCase(),
    discountAmount:
      typeof data?.discountAmount === 'string' || typeof data?.discountAmount === 'number'
        ? String(data.discountAmount)
        : '0.00',
  };
}

export async function removeCheckoutCoupon(sessionId: string): Promise<void> {
  await checkoutProxyRequest<unknown>(
    `/checkout/sessions/${encodeURIComponent(sessionId)}/coupon`,
    { method: 'DELETE' }
  );
}

export async function placeOrderRequest(input: {
  checkoutSessionId: string;
  idempotencyKey: string;
  customerNotes?: string;
}): Promise<PlacedOrderDto> {
  const data = await checkoutProxyRequest<unknown>('/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({
      checkoutSessionId: input.checkoutSessionId,
      ...(input.customerNotes?.trim() ? { customerNotes: input.customerNotes.trim() } : {}),
    }),
  });
  const parsed = parsePlacedOrder(data);
  if (!parsed) {
    throw new ApiError({ status: 500, message: 'Unexpected order confirmation payload.' });
  }
  return parsed;
}

export async function initiatePaymentRequest(orderId: string): Promise<PaymentInitiateResultDto> {
  const data = await checkoutProxyRequest<unknown>('/payments/initiate', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
  const parsed = parsePaymentInitiate(data);
  if (!parsed) {
    throw new ApiError({
      status: 500,
      message: 'Payment gateway did not return a valid secure redirect URL.',
    });
  }
  return parsed;
}

export async function fetchPaymentStatus(orderId: string): Promise<PaymentStatusDto> {
  const data = await checkoutProxyRequest<unknown>(
    `/payments/${encodeURIComponent(orderId)}/status`,
    { method: 'GET' }
  );
  const parsed = parsePaymentStatus(data);
  if (!parsed) {
    throw new ApiError({ status: 500, message: 'Unexpected payment status payload.' });
  }
  return parsed;
}

export async function recordCheckoutEvent(
  sessionId: string,
  type:
    | 'CHECKOUT_STARTED'
    | 'CUSTOMER_INFO_ENTERED'
    | 'SHIPPING_INFO_ENTERED'
    | 'PAYMENT_METHOD_SELECTED'
    | 'CHECKOUT_STEP_COMPLETED'
    | 'ORDER_PLACED',
  metadata?: { step?: string; method?: string }
): Promise<void> {
  try {
    await checkoutProxyRequest<unknown>(
      `/checkout/sessions/${encodeURIComponent(sessionId)}/events`,
      {
        method: 'POST',
        body: JSON.stringify({ type, metadata: metadata ?? {} }),
      }
    );
  } catch {
    // Non-blocking telemetry
  }
}
