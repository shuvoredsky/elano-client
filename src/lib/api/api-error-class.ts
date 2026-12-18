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

/**
 * Zero-dependency ApiError class so fetch-based feature clients and React Query
 * do not pull `axios` into the shared storefront shell bundle.
 */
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
