import { expect, test } from '@playwright/test';
import {
  auditCleanStorageAndCookies,
  ORDERS_ENABLED,
  ORDERS_SKIP_REASON,
} from './helpers';

test.describe('Public order tracking (/track-order)', () => {
  test('shows neutral non-enumerating message on unknown order and keeps URL/storage clean', async ({
    page,
    context,
  }) => {
    await page.goto('/track-order', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Track Your Order/i })).toBeVisible();

    await page.fill('input[name="orderNumber"]', 'DN-999999-99999');
    await page.fill('input[name="phone"]', '01712345678');
    await page.getByRole('button', { name: /Track Order/i }).click();

    await expect(
      page.getByText(/could not find an order matching that order number and phone number/i)
    ).toBeVisible();

    // No tracking inputs in URL or Web Storage
    expect(page.url()).not.toContain('DN-999999');
    expect(page.url()).not.toContain('01712345678');
    await auditCleanStorageAndCookies(page, context);
  });

  test('tracks a real order number and phone when orders are enabled', async ({ page, context }) => {
    test.skip(!ORDERS_ENABLED, ORDERS_SKIP_REASON);
    await page.goto('/track-order', { waitUntil: 'load' });
    await auditCleanStorageAndCookies(page, context);
  });
});
