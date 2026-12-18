import 'server-only';
import { getServerConfig } from '@/lib/server-config';
import { ApiError } from './api-error';
import type { ApiSuccessResponse } from './types';

export interface ServerFetchOptions {
  revalidate?: number | false;
  tags?: string[];
  timeoutMs?: number;
  headers?: HeadersInit;
}

/**
 * Direct server-to-server fetcher for SSR/ISR pages.
 * Calls `API_BASE_URL/api/v1/...` directly (NEVER through `/api/proxy`) with Next.js cache tags & revalidate.
 */
export async function serverFetch<TData>(
  apiPath: string,
  options: ServerFetchOptions = {}
): Promise<ApiSuccessResponse<TData>> {
  const { API_BASE_URL } = getServerConfig();
  const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  const fullPath = cleanPath.startsWith('/api/v1') ? cleanPath : `/api/v1${cleanPath}`;
  const url = `${API_BASE_URL}${fullPath}`;

  const { revalidate, tags, timeoutMs = 7000, headers } = options;

  const nextOptions =
    revalidate !== undefined || (tags && tags.length > 0)
      ? {
          ...(revalidate !== undefined ? { revalidate } : {}),
          ...(tags && tags.length > 0 ? { tags } : {}),
        }
      : undefined;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...headers,
      },
      ...(nextOptions ? { next: nextOptions } : { cache: 'no-store' }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const json = (await res.json().catch(() => null)) as
      | ApiSuccessResponse<TData>
      | { success?: false; message?: string; code?: string }
      | null;

    if (!res.ok || !json || json.success !== true) {
      throw new ApiError({
        status: res.status,
        message:
          (json && 'message' in json && typeof json.message === 'string' && json.message) ||
          `Server fetch failed (${res.status})`,
        code: json && 'code' in json && typeof json.code === 'string' ? json.code : undefined,
      });
    }

    return json;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError({
      status: 0,
      message: err instanceof Error ? err.message : 'Unable to connect to API server',
      isNetworkError: true,
    });
  }
}
