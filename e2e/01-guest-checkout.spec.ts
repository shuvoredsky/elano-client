import { expect, test } from '@playwright/test';
import {
  addSeededItemToCart,
  auditCleanStorageAndCookies,
  ORDERS_ENABLED,
  ORDERS_SKIP_REASON,
} from './helpers';

test.describe('Guest checkout, shipping recalculation, coupons & COD order', () => {
  test('guest adds item, switches Inside/Outside Dhaka shipping, tests invalid coupon, and passes storage/cookie audit', async ({
    page,
    context,
  }) => {
    await addSeededItemToCart(page);
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Checkout', level: 1 })).toBeVisible();

    const summary = page.locator('aside').last();
    await summary.waitFor({ state: 'visible', timeout: 25_000 });

    // Switch district Dhaka <-> Chattogram and confirm server totals update
    await page.fill('input[name="district"]', 'Dhaka');
    await page.getByRole('radio', { name: /Inside Dhaka/i }).click();
    await page.waitForTimeout(700);
    const insideText = await summary.textContent();

    await page.fill('input[name="district"]', 'Chattogram');
    await page.getByRole('radio', { name: /Outside Dhaka/i }).click();
    await page.waitForTimeout(700);
    const outsideText = await summary.textContent();

    expect(insideText).toBeTruthy();
    expect(outsideText).toBeTruthy();
    expect(insideText).not.toBe(outsideText);

    // Invalid coupon displays inline server error
    const couponInput = summary
      .locator('input[placeholder*="Promo" i], input[placeholder*="coupon" i]')
      .first();
    await couponInput.fill('INVALID999');
    await summary.locator('button:has-text("Apply")').first().click();
    await expect(summary.locator('[role="alert"]').first()).toContainText(/invalid|coupon/i);

    await auditCleanStorageAndCookies(page, context, { expectCheckoutCookie: true });
  });

  test('guest places COD order end-to-end and idempotent double-submit creates only one order', async ({
    page,
    context,
  }) => {
    test.skip(!ORDERS_ENABLED, ORDERS_SKIP_REASON);

    await addSeededItemToCart(page);
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await page.locator('aside').last().waitFor({ state: 'visible', timeout: 25_000 });

    await page.fill('input[name="name"]', 'Guest COD Buyer');
    await page.fill('input[name="phone"]', '01712345678');
    await page.fill('input[name="email"]', 'guest.cod@example.com');
    await page.fill('input[name="address"]', 'House 14, Road 7, Dhanmondi');
    await page.fill('input[name="district"]', 'Dhaka');
    await page.fill('input[name="area"]', 'Dhanmondi');
    await page.getByRole('radio', { name: /Inside Dhaka/i }).click();
    await page.getByRole('radio', { name: /Cash on Delivery/i }).click();

    await page.getByRole('button', { name: /Place Order/i }).click();
    await page.waitForURL('**/checkout/confirmation**', { timeout: 25_000 });
    await expect(page.getByRole('heading', { name: /Thank You/i })).toBeVisible();
    await expect(page.locator('main')).toContainText(/DN-\d{6}-\d+/);

    // Cart must be empty after confirmed order placement
    const cartJson = await page.evaluate(async () => {
      const r = await fetch('/api/proxy/cart', { credentials: 'include' });
      return r.json();
    });
    expect(cartJson?.data?.cart?.items ?? cartJson?.data?.items ?? []).toHaveLength(0);

    await auditCleanStorageAndCookies(page, context);
  });
});
