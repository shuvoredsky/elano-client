import { ApiError, type ApiErrorOptions, type ApiFieldError } from './api-error-class';

export { ApiError, type ApiErrorOptions, type ApiFieldError };

interface AxiosErrorLike {
  isAxiosError: true;
  message?: string;
  response?: {
    status?: number;
    data?: BackendErrorPayload;
  };
}

function isAxiosErrorLike(error: unknown): error is AxiosErrorLike {
  return (
    Boolean(error) &&
    typeof error === 'object' &&
    'isAxiosError' in (error as Record<string, unknown>) &&
    (error as Record<string, unknown>).isAxiosError === true
  );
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

  if (isAxiosErrorLike(error)) {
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
