import axios from 'axios';

export interface ApiFieldError {
  field?: string;
  message: string;
}

export interface ApiErrorOptions {
  status: number;
  message: string;
  code?: string;
  fieldErrors?: ApiFieldError[];
  isNetworkError?: boolean;
  details?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fieldErrors: ApiFieldError[];
  readonly isNetworkError: boolean;
  readonly details?: unknown;

  constructor(options: ApiErrorOptions) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.fieldErrors = options.fieldErrors ?? [];
    this.isNetworkError = options.isNetworkError ?? false;
    this.details = options.details;
  }
}

interface BackendErrorPayload {
  message?: unknown;
  code?: unknown;
  errors?: unknown;
}

function parseFieldErrors(raw: unknown): ApiFieldError[] {
  if (!Array.isArray(raw)) return [];
  const list: ApiFieldError[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const msg = typeof rec.message === 'string' ? rec.message : null;
      if (msg) {
        list.push({
          field: typeof rec.field === 'string' ? rec.field : typeof rec.path === 'string' ? rec.path : undefined,
          message: msg,
        });
      }
    }
  }
  return list;
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as BackendErrorPayload | undefined;
    const message =
      typeof data?.message === 'string' && data.message.trim().length > 0
        ? data.message
        : status === 0
          ? 'Unable to reach the server. Please check your connection and try again.'
          : error.message || 'Request failed';

    return new ApiError({
      status,
      message,
      code: typeof data?.code === 'string' ? data.code : undefined,
      fieldErrors: parseFieldErrors(data?.errors),
      isNetworkError: status === 0,
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      status: 0,
      message: error.message || 'Unexpected error occurred',
      isNetworkError: error.name === 'AbortError' || error.name === 'TimeoutError',
    });
  }

  return new ApiError({
    status: 0,
    message: 'Unexpected error occurred',
  });
}
