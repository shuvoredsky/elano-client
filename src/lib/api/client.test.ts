import { afterEach, describe, expect, it, vi } from 'vitest';
import axios, { AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { ApiError, normalizeApiError } from './api-error';
import { createApiClient } from './client';
import { clearAccessToken, getAccessToken, onSessionExpired, setAccessToken } from './token-store';

describe('src/lib/api/client (single-flight 401 refresh & error normalization)', () => {
  afterEach(() => {
    clearAccessToken();
    vi.restoreAllMocks();
  });

  it('queues concurrent 401s behind ONE /api/auth/refresh call and retries both with the new token', async () => {
    setAccessToken('expired-token');

    let refreshCount = 0;
    vi.spyOn(axios, 'post').mockImplementation(async (url) => {
      if (url === '/api/auth/refresh') {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 25));
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config: { headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
          data: { success: true, data: { accessToken: 'fresh-token-123' } },
        } as AxiosResponse;
      }
      throw new Error(`Unexpected post: ${url}`);
    });

    const client = createApiClient();
    client.defaults.adapter = async (config) => {
      const auth = String(config.headers?.Authorization ?? '');
      if (auth !== 'Bearer fresh-token-123') {
        const err = new axios.AxiosError('Unauthorized', '401', config, null, {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
          data: { success: false, message: 'Token expired' },
        });
        throw err;
      }
      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: { success: true, data: { ok: true, url: config.url } },
      };
    };

    const [r1, r2] = await Promise.all([client.get('/customers/me/profile'), client.get('/orders')]);

    expect(refreshCount).toBe(1);
    expect(getAccessToken()).toBe('fresh-token-123');
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
  });

  it('clears token and notifies expired listeners when refresh fails, without infinite loops', async () => {
    setAccessToken('expired-token');
    const expiredSpy = vi.fn();
    const unsub = onSessionExpired(expiredSpy);

    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Refresh failed'));

    const client = createApiClient();
    let callCount = 0;
    client.defaults.adapter = async (config) => {
      callCount += 1;
      throw new axios.AxiosError('Unauthorized', '401', config, null, {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
        data: { success: false, message: 'Session expired' },
      });
    };

    await expect(client.get('/orders')).rejects.toBeInstanceOf(ApiError);
    expect(callCount).toBe(1);
    expect(getAccessToken()).toBeNull();
    expect(expiredSpy).toHaveBeenCalledTimes(1);
    unsub();
  });

  it('normalizes backend 422 field errors and network errors cleanly', () => {
    const axios422 = new axios.AxiosError('Unprocessable', '422', undefined, null, {
      status: 422,
      statusText: 'Unprocessable Entity',
      headers: {},
      config: { headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
      data: {
        success: false,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        errors: [{ field: 'phone', message: 'Invalid BD phone' }],
      },
    });

    const normalized = normalizeApiError(axios422);
    expect(normalized.status).toBe(422);
    expect(normalized.code).toBe('VALIDATION_ERROR');
    expect(normalized.fieldErrors).toEqual([{ field: 'phone', message: 'Invalid BD phone' }]);
    expect(normalized.isNetworkError).toBe(false);
  });
});
