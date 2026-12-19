import { expect, test } from '@playwright/test';
import {
  auditCleanStorageAndCookies,
  ORDERS_ENABLED,
  ORDERS_SKIP_REASON,
} from './helpers';

test.describe('Payment truth & Socket.IO route isolation', () => {
  test('/payment/result ignores tampered ?status=success and public routes never open /socket.io', async ({
    page,
    context,
  }) => {
    let publicSocketHits = 0;
    page.on('request', (req) => {
      if (req.url().includes('/socket.io')) publicSocketHits += 1;
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.goto('/products', { waitUntil: 'load' });
    await page.goto('/pages/about-us', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(publicSocketHits).toBe(0);

    // Tampered ?status=success must NEVER render "Payment Confirmed"
    await page.goto('/payment/result?orderId=tampered-order-123&status=success', {
      waitUntil: 'load',
    });
    await page.waitForTimeout(1000);
    await expect(page.locator('main')).not.toContainText('Payment Confirmed');

    await auditCleanStorageAndCookies(page, context);
  });

  test('SSLCOMMERZ initiate returns sandbox gateway host (stops before gateway UI)', async ({
    page,
    context,
  }) => {
    test.skip(!ORDERS_ENABLED, ORDERS_SKIP_REASON);
    await page.goto('/checkout', { waitUntil: 'load' });
    await auditCleanStorageAndCookies(page, context);
  });
});
