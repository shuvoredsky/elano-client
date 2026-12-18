'use client';

import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { normalizeApiError } from './api-error';
import { getAccessToken, notifySessionExpired, setAccessToken } from './token-store';

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

interface RefreshResponse {
  success?: boolean;
  data?: {
    accessToken?: string;
  };
}

let inFlightRefresh: Promise<string | null> | null = null;

async function executeRefreshRequest(): Promise<string | null> {
  const res = await axios.post<RefreshResponse>(
    '/api/auth/refresh',
    {},
    { withCredentials: true, timeout: 10_000 }
  );
  const nextToken = res.data?.data?.accessToken ?? null;
  if (nextToken) {
    setAccessToken(nextToken);
  }
  return nextToken;
}

/**
 * Coordinates token refresh across concurrent 401s (single-flight) and across browser tabs
 * using the Web Locks API (`navigator.locks`) when available, with graceful fallback.
 */
export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const run = async (): Promise<string | null> => {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    if (locks && typeof locks.request === 'function') {
      return locks.request('diano-auth-refresh-lock', async () => executeRefreshRequest());
    }
    return executeRefreshRequest();
  };

  inFlightRefresh = run()
    .catch(() => null)
    .finally(() => {
      inFlightRefresh = null;
    });

  return inFlightRefresh;
}

export function createApiClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: '/api/proxy',
    withCredentials: true,
    timeout: 15_000,
    headers: {
      Accept: 'application/json',
    },
  });

  instance.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalConfig = error.config as RetryableConfig | undefined;
      const status = error.response?.status;

      if (status === 401 && originalConfig && !originalConfig._retried) {
        originalConfig._retried = true;
        const newToken = await refreshAccessTokenSingleFlight();

        if (newToken) {
          originalConfig.headers.Authorization = `Bearer ${newToken}`;
          return instance.request(originalConfig);
        }

        notifySessionExpired();
      }

      return Promise.reject(normalizeApiError(error));
    }
  );

  return instance;
}

export const apiClient = createApiClient();
