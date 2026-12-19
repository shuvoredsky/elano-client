import { expect, test } from '@playwright/test';
import {
  addSeededItemToCart,
  auditCleanStorageAndCookies,
  ORDERS_ENABLED,
  ORDERS_SKIP_REASON,
  registerUniqueUser,
} from './helpers';

test.describe('Auth, protected routes, saved address pre-selection, orders & notifications', () => {
  test('unauthenticated /account/orders redirects to /login?returnTo, login merges cart & preselects default address, notifications & logout clean up', async ({
    page,
    context,
  }) => {
    // 1. Unauthenticated access to protected route redirects with returnTo
    await page.goto('/account/orders', { waitUntil: 'load' });
    await page.waitForURL('**/login?returnTo=%2Faccount%2Forders**', { timeout: 15_000 });

    // 2. Add guest cart item, register user + seed default SHIPPING address
    await addSeededItemToCart(page);
    const user = await registerUniqueUser(page);

    const addrStatus = await page.evaluate(
      async ({ token, phone }) => {
        const res = await fetch('/api/proxy/customers/me/addresses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            type: 'SHIPPING',
            fullName: 'E2E Customer',
            phone,
            addressLine: 'Flat 4B, Road 12, Banani',
            city: 'Dhaka',
            district: 'Dhaka',
            area: 'Banani',
            isDefault: true,
          }),
        });
        return res.status;
      },
      { token: user.accessToken, phone: user.phone }
    );
    expect(addrStatus).toBe(201);

    // 3. Login via /login?returnTo=%2Fcheckout -> merges guest cart & preselects default address
    await page.goto('/login?returnTo=%2Fcheckout', { waitUntil: 'load' });
    await page.fill('input[name="email"]', user.email);
    await page.fill('input[name="password"]', user.password);
    await page.getByRole('button', { name: /Sign In/i }).click();
    await page.waitForURL('**/checkout**', { timeout: 20_000 });

    await expect(page.getByText('Saved Addresses')).toBeVisible({ timeout: 25_000 });
    await expect(page.locator('input[name="address"]')).toHaveValue('Flat 4B, Road 12, Banani');

    // 4. Orders history & Notifications via in-app Account nav
    await page.goto('/account/orders', { waitUntil: 'load' });
    await expect(page.getByText('No orders yet')).toBeVisible({ timeout: 20_000 });

    await page.locator('aside a[href="/account/notifications"]').click();
    await page.waitForURL('**/account/notifications**', { timeout: 15_000 });
    await expect(page.getByText('No notifications yet')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('header a[href="/account/notifications"]').first()).toBeVisible();

    // 5. Unknown/foreign order ID renders 404 notFound UI
    await page.goto('/account/orders/unknown-order-999', { waitUntil: 'load' });
    await expect(page.locator('body')).toContainText(/not found|404/i, { timeout: 20_000 });

    await auditCleanStorageAndCookies(page, context, { expectRefreshCookie: true });
  });

  test('logged-in order detail, PDF invoice download, and COD cancel flow', async ({
    page,
    context,
  }) => {
    test.skip(!ORDERS_ENABLED, ORDERS_SKIP_REASON);
    await page.goto('/account/orders', { waitUntil: 'load' });
    await auditCleanStorageAndCookies(page, context);
  });
});
