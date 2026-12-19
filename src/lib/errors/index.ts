import { ApiError, normalizeApiError } from '@/lib/api/api-error';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface MappedFieldError {
  field: string;
  message: string;
}

/**
 * Maps any error (ApiError, AxiosError, Error, unknown) to a friendly, safe user message.
 * Never exposes raw stack traces, SQL/Prisma messages, or internal status codes.
 */
export function mapApiErrorToUserMessage(error: unknown): string {
  const apiError = error instanceof ApiError ? error : normalizeApiError(error);

  if (apiError.isNetworkError || apiError.status === 0) {
    return UI_STRINGS.errors.networkOffline;
  }

  switch (apiError.status) {
    case 400:
    case 422:
      return apiError.fieldErrors.length > 0
        ? UI_STRINGS.errors.validationFailed
        : sanitizeServerMessage(apiError.message, UI_STRINGS.errors.validationFailed);
    case 401:
      return UI_STRINGS.errors.sessionExpired;
    case 403:
      return UI_STRINGS.errors.forbidden;
    case 404:
      return UI_STRINGS.errors.notFound;
    case 409:
      return sanitizeServerMessage(apiError.message, UI_STRINGS.errors.conflict);
    case 429:
      return UI_STRINGS.errors.rateLimited;
    default:
      if (apiError.status >= 500) {
        return UI_STRINGS.errors.serverError;
      }
      return sanitizeServerMessage(apiError.message, UI_STRINGS.errors.genericErrorDescription);
  }
}

function sanitizeServerMessage(message: string | undefined, fallback: string): string {
  if (!message) return fallback;
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > 180) return fallback;
  // Block accidental stack traces or internal DB/code leaks
  if (/prisma|sql|syntax error|at\s+\w+\s*\(|ECONNREFUSED|status code \d{3}/i.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

/**
 * Extracts field-level validation errors from an ApiError for React Hook Form `setError`.
 */
export function extractFieldErrors(error: unknown): MappedFieldError[] {
  const apiError = error instanceof ApiError ? error : normalizeApiError(error);
  return apiError.fieldErrors
    .filter((item): item is { field: string; message: string } => Boolean(item.field && item.message))
    .map((item) => ({ field: item.field, message: item.message }));
}

/**
 * Centralized PII-free error reporting hook.
 * Logs in development and provides a single integration point for Sentry/monitoring later.
 */
export function reportError(error: unknown, context?: { scope?: string; extra?: Record<string, string | number | boolean> }): void {
  if (process.env.NODE_ENV !== 'development') return;
  const apiError = error instanceof ApiError ? error : normalizeApiError(error);
  const label = `[DIANO:${context?.scope ?? 'app'}] ${apiError.status || 'ERR'} ${apiError.message || 'Unknown error'}`;
  const meta = {
    status: apiError.status,
    code: apiError.code ?? 'UNKNOWN',
    message: apiError.message,
    ...context?.extra,
  };
  // Use warn for expected 4xx client/rate-limit errors so Next.js dev overlay only pops on unexpected 5xx/runtime errors
  if (apiError.status >= 400 && apiError.status < 500) {
    console.warn(label, meta);
    return;
  }
  console.error(label, meta);
}
