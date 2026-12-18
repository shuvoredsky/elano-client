import { ApiError, type ApiFieldError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import type { AuthUserSummary } from '@/stores/auth-store';

export interface AuthSessionResponse {
  accessToken: string;
  user: AuthUserSummary;
}

export interface LoginHistoryEntry {
  id: string;
  email: string;
  status: string;
  reason?: string | null;
  ip?: string | null;
  device?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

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

async function authBffRequest<T>(
  action: string,
  init: RequestInit & { requireAuth?: boolean }
): Promise<T> {
  const { requireAuth, headers, ...rest } = init;
  const merged = new Headers(headers);
  if (rest.body && !merged.has('Content-Type')) {
    merged.set('Content-Type', 'application/json');
  }
  if (requireAuth) {
    const token = getAccessToken();
    if (token) merged.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`/api/auth/${action}`, {
      credentials: 'include',
      ...rest,
      headers: merged,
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

function parseAuthSession(data: unknown): AuthSessionResponse {
  if (!data || typeof data !== 'object') {
    throw new ApiError({ status: 500, message: 'Unexpected authentication response.' });
  }
  const rec = data as Record<string, unknown>;
  const accessToken = typeof rec.accessToken === 'string' ? rec.accessToken : '';
  const rawUser = rec.user as Record<string, unknown> | undefined;

  if (!accessToken || !rawUser || typeof rawUser.id !== 'string' || typeof rawUser.email !== 'string') {
    throw new ApiError({ status: 500, message: 'Incomplete session payload from server.' });
  }

  return {
    accessToken,
    user: {
      id: rawUser.id,
      name: typeof rawUser.name === 'string' ? rawUser.name : '',
      email: rawUser.email,
      phone: typeof rawUser.phone === 'string' ? rawUser.phone : null,
    },
  };
}

export async function loginRequest(input: {
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  const data = await authBffRequest<unknown>('login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return parseAuthSession(data);
}

export async function registerRequest(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthSessionResponse> {
  const payload = {
    name: input.name,
    email: input.email,
    password: input.password,
    ...(input.phone && input.phone.trim() ? { phone: input.phone.trim() } : {}),
  };
  const data = await authBffRequest<unknown>('register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseAuthSession(data);
}

export async function logoutRequest(): Promise<void> {
  await authBffRequest<unknown>('logout', {
    method: 'POST',
    body: '{}',
    requireAuth: true,
  });
}

export async function logoutAllRequest(): Promise<void> {
  await authBffRequest<unknown>('logout-all', {
    method: 'POST',
    body: '{}',
    requireAuth: true,
  });
}

export async function forgotPasswordRequest(email: string): Promise<{ message: string }> {
  const data = await authBffRequest<{ message?: string } | null>('forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return {
    message:
      data?.message ||
      'If an account exists with this email, a password reset link has been sent.',
  };
}

export async function resetPasswordRequest(input: {
  token: string;
  newPassword: string;
}): Promise<void> {
  await authBffRequest<unknown>('reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function verifyEmailRequest(token: string): Promise<void> {
  await authBffRequest<unknown>('verify-email', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function changePasswordRequest(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await authBffRequest<unknown>('change-password', {
    method: 'POST',
    body: JSON.stringify(input),
    requireAuth: true,
  });
}

export async function fetchLoginHistory(): Promise<LoginHistoryEntry[]> {
  const data = await authBffRequest<unknown>('login-history', {
    method: 'GET',
    requireAuth: true,
  });
  if (!Array.isArray(data)) return [];
  return data
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : String(item.createdAt ?? Math.random()),
      email: typeof item.email === 'string' ? item.email : '',
      status: typeof item.status === 'string' ? item.status : 'SUCCESS',
      reason: typeof item.reason === 'string' ? item.reason : null,
      ip: typeof item.ip === 'string' ? item.ip : null,
      device: typeof item.device === 'string' ? item.device : null,
      userAgent: typeof item.userAgent === 'string' ? item.userAgent : null,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    }));
}
