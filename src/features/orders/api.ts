import { ApiError, type ApiFieldError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import {
  parseOrder,
  parseOrdersListResponse,
  parseOrderTrackResult,
  parseReturnReasons,
  parseReturnRequest,
  parseReturnRequestsList,
} from './parsers';
import type {
  OrderDto,
  OrdersListResponseDto,
  OrderTrackResultDto,
  ReturnReasonDto,
  ReturnRequestDto,
} from './types';

interface ApiEnvelope {
  success?: boolean;
  data?: unknown;
  meta?: unknown;
  pagination?: unknown;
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

async function ordersProxyFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    return await fetch(`/api/proxy${path}`, {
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
}

async function ordersJsonRequest(path: string, init: RequestInit = {}): Promise<ApiEnvelope> {
  const res = await ordersProxyFetch(path, init);
  const json = (await res.json().catch(() => null)) as ApiEnvelope | null;

  if (!res.ok) {
    const retryAfter = res.headers.get('retry-after') || res.headers.get('ratelimit-reset');
    throw new ApiError({
      status: res.status,
      message: json?.message || 'Request failed',
      code: json?.code,
      fieldErrors: parseFieldErrors(json?.errors),
      details: retryAfter ? { retryAfter, body: json } : json,
    });
  }

  return json ?? {};
}

export async function fetchMyOrders(page = 1, limit = 10): Promise<OrdersListResponseDto> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const envelope = await ordersJsonRequest(`/orders?${params.toString()}`, { method: 'GET' });
  return parseOrdersListResponse(envelope);
}

export async function fetchMyOrderById(orderId: string): Promise<OrderDto> {
  const envelope = await ordersJsonRequest(`/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
  });
  return parseOrder(envelope.data);
}

export async function cancelMyOrderRequest(orderId: string, reason?: string): Promise<OrderDto> {
  const envelope = await ordersJsonRequest(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    body: JSON.stringify(reason ? { reason } : {}),
  });
  return parseOrder(envelope.data);
}

export async function downloadOrderInvoiceBlob(
  orderId: string
): Promise<{ blob: Blob; filename: string }> {
  const res = await ordersProxyFetch(`/orders/${encodeURIComponent(orderId)}/invoice`, {
    method: 'GET',
    headers: { Accept: 'application/pdf' },
  });

  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as ApiEnvelope | null;
    throw new ApiError({
      status: res.status,
      message: json?.message || 'Could not download invoice.',
      code: json?.code,
    });
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('pdf')) {
    throw new ApiError({
      status: 502,
      message: 'Server returned an unexpected invoice format.',
      code: 'INVALID_INVOICE_FORMAT',
    });
  }

  const disposition = res.headers.get('content-disposition') || '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] || `invoice-${orderId}.pdf`;
  const blob = await res.blob();
  return { blob, filename };
}

export async function trackOrderRequest(input: {
  orderNumber: string;
  phone: string;
}): Promise<OrderTrackResultDto> {
  const envelope = await ordersJsonRequest('/orders/track', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return parseOrderTrackResult(envelope.data);
}

export async function fetchReturnReasons(): Promise<ReturnReasonDto[]> {
  const envelope = await ordersJsonRequest('/reasons', { method: 'GET' });
  return parseReturnReasons(envelope.data);
}

export async function fetchMyReturns(): Promise<ReturnRequestDto[]> {
  const envelope = await ordersJsonRequest('/orders/returns/my', { method: 'GET' });
  return parseReturnRequestsList(envelope.data);
}

export async function submitReturnRequest(
  orderId: string,
  payload: {
    items: Array<{ orderItemId: string; quantity: number; reasonId?: string }>;
    reasonId?: string;
    customerNote?: string;
  }
): Promise<ReturnRequestDto> {
  const envelope = await ordersJsonRequest(`/orders/${encodeURIComponent(orderId)}/returns`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const parsed = parseReturnRequest(envelope.data);
  if (!parsed) {
    throw new ApiError({ status: 502, message: 'Invalid return response from server.' });
  }
  return parsed;
}

export async function reinitiateOrderPayment(orderId: string): Promise<{ gatewayUrl: string }> {
  const envelope = await ordersJsonRequest('/payments/initiate', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
  const rec = envelope.data as { gatewayUrl?: unknown } | null;
  const gatewayUrl = typeof rec?.gatewayUrl === 'string' ? rec.gatewayUrl.trim() : '';
  if (!gatewayUrl.startsWith('https://')) {
    throw new ApiError({
      status: 502,
      message: 'Payment gateway URL is unavailable. Please try again later.',
    });
  }
  return { gatewayUrl };
}
