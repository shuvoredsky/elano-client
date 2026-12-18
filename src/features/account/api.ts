import { ApiError, type ApiFieldError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import type {
  ConsentPreferenceDto,
  CustomerAddressDto,
  CustomerProfileDto,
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

async function accountProxyRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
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

export function fetchCustomerProfile(): Promise<CustomerProfileDto> {
  return accountProxyRequest<CustomerProfileDto>('/customers/me/profile', { method: 'GET' });
}

export function updateCustomerProfile(input: {
  name?: string;
  phone?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  dateOfBirth?: string;
}): Promise<CustomerProfileDto> {
  return accountProxyRequest<CustomerProfileDto>('/customers/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchCustomerAddresses(): Promise<CustomerAddressDto[]> {
  return accountProxyRequest<CustomerAddressDto[]>('/customers/me/addresses', { method: 'GET' });
}

export function createCustomerAddress(input: {
  type: 'SHIPPING' | 'BILLING';
  isDefault: boolean;
  fullName: string;
  phone: string;
  alternativePhone?: string;
  addressLine: string;
  district: string;
  city: string;
  area?: string;
  postalCode?: string;
  landmark?: string;
}): Promise<CustomerAddressDto> {
  return accountProxyRequest<CustomerAddressDto>('/customers/me/addresses', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCustomerAddress(
  addressId: string,
  input: Partial<{
    type: 'SHIPPING' | 'BILLING';
    isDefault: boolean;
    fullName: string;
    phone: string;
    alternativePhone?: string;
    addressLine: string;
    district: string;
    city: string;
    area?: string;
    postalCode?: string;
    landmark?: string;
  }>
): Promise<CustomerAddressDto> {
  return accountProxyRequest<CustomerAddressDto>(
    `/customers/me/addresses/${encodeURIComponent(addressId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    }
  );
}

export function deleteCustomerAddress(addressId: string): Promise<void> {
  return accountProxyRequest<void>(
    `/customers/me/addresses/${encodeURIComponent(addressId)}`,
    { method: 'DELETE' }
  );
}

export function fetchCustomerConsents(): Promise<ConsentPreferenceDto[]> {
  return accountProxyRequest<ConsentPreferenceDto[]>('/customers/me/consents', { method: 'GET' });
}

export function updateCustomerConsents(
  consents: ConsentPreferenceDto[]
): Promise<ConsentPreferenceDto[]> {
  return accountProxyRequest<ConsentPreferenceDto[]>('/customers/me/consents', {
    method: 'PATCH',
    body: JSON.stringify({ consents }),
  });
}

export function exportCustomerData(): Promise<unknown> {
  return accountProxyRequest<unknown>('/customers/me/data-export', { method: 'GET' });
}

export function deleteCustomerAccount(): Promise<void> {
  return accountProxyRequest<void>('/customers/me/delete-account', {
    method: 'POST',
    body: '{}',
  });
}
