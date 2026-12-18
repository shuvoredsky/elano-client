import { afterEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/api-error';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { extractFieldErrors, mapApiErrorToUserMessage } from './index';
import { notify } from '../notify';

describe('src/lib/errors & src/lib/notify', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps every HTTP status class to safe, user-friendly messages', () => {
    expect(mapApiErrorToUserMessage(new ApiError({ status: 0, message: 'ECONNREFUSED', isNetworkError: true }))).toBe(
      UI_STRINGS.errors.networkOffline
    );
    expect(mapApiErrorToUserMessage(new ApiError({ status: 401, message: 'jwt expired' }))).toBe(
      UI_STRINGS.errors.sessionExpired
    );
    expect(mapApiErrorToUserMessage(new ApiError({ status: 403, message: 'Forbidden' }))).toBe(
      UI_STRINGS.errors.forbidden
    );
    expect(mapApiErrorToUserMessage(new ApiError({ status: 404, message: 'Not found' }))).toBe(
      UI_STRINGS.errors.notFound
    );
    expect(mapApiErrorToUserMessage(new ApiError({ status: 409, message: 'Only 1 unit left in stock' }))).toBe(
      'Only 1 unit left in stock'
    );
    expect(mapApiErrorToUserMessage(new ApiError({ status: 429, message: 'Too many requests' }))).toBe(
      UI_STRINGS.errors.rateLimited
    );
    expect(
      mapApiErrorToUserMessage(new ApiError({ status: 500, message: 'PrismaClientKnownRequestError: SQL syntax' }))
    ).toBe(UI_STRINGS.errors.serverError);
  });

  it('extracts field-level validation errors cleanly', () => {
    const err = new ApiError({
      status: 422,
      message: 'Validation failed',
      fieldErrors: [
        { field: 'email', message: 'Email is invalid' },
        { message: 'General message without field' },
        { field: 'phone', message: 'Invalid BD phone' },
      ],
    });
    expect(extractFieldErrors(err)).toEqual([
      { field: 'email', message: 'Email is invalid' },
      { field: 'phone', message: 'Invalid BD phone' },
    ]);
  });

  it('passes deterministic toast IDs to prevent duplicate stacking', () => {
    const spy = vi.spyOn(toast, 'success').mockReturnValue('1');
    notify.success('Added to your bag.');
    notify.success('Added to your bag.');
    expect(spy).toHaveBeenCalledTimes(2);
    const firstId = spy.mock.calls[0]?.[1]?.id;
    const secondId = spy.mock.calls[1]?.[1]?.id;
    expect(firstId).toBeDefined();
    expect(firstId).toBe(secondId);
  });
});
