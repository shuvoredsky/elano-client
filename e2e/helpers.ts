import { expect, type BrowserContext, type Page } from '@playwright/test';

export const ORDERS_ENABLED = process.env.E2E_ORDERS_ENABLED === '1';
export const ORDERS_SKIP_REASON =
  'Blocked by diano-server POST /orders 404 bug (orders.repository.ts:350 queries where: { id } instead of sessionId). Set E2E_ORDERS_ENABLED=1 once patched.';

export async function auditCleanStorageAndCookies(
  page: Page,
  context: BrowserContext,
  options: { expectRefreshCookie?: boolean; expectCheckoutCookie?: boolean } = {}
) {
  const storage = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
  }));
  // Never store auth/guest tokens or secrets in Web Storage
  for (const key of [...storage.local, ...storage.session]) {
    expect(key.toLowerCase()).not.toMatch(/token|secret|password|auth|session/);
  }

  const cookies = await context.cookies();
  const refresh = cookies.find((c) => c.name === 'diano_refresh_token');
  if (options.expectRefreshCookie) {
    expect(refresh).toBeDefined();
    expect(refresh?.httpOnly).toBe(true);
    expect(refresh?.path).toBe('/api/auth');
  }
  const checkoutSecret = cookies.find((c) => c.name === 'diano_checkout_secret');
  if (options.expectCheckoutCookie) {
    expect(checkoutSecret).toBeDefined();
    expect(checkoutSecret?.httpOnly).toBe(true);
    expect(checkoutSecret?.path).toBe('/api/proxy');
  }
  const cartToken = cookies.find((c) => c.name === 'diano_cart_token');
  if (cartToken) {
    expect(cartToken.httpOnly).toBe(true);
    expect(cartToken.path).toBe('/api/proxy');
  }
}

export async function addSeededItemToCart(page: Page) {
  await page.goto('/products/panjabi', { waitUntil: 'load' });
  const addBtn = page.getByRole('button', { name: /add to bag|add to cart/i }).first();
  await addBtn.waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(400);
  const [res] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes('/api/proxy/cart/items') && r.request().method() === 'POST',
      { timeout: 15_000 }
    ),
    addBtn.click(),
  ]);
  expect(res.ok()).toBe(true);
  await page.waitForTimeout(300);
}

export async function registerUniqueUser(page: Page) {
  const suffix = String(Date.now()).slice(-8);
  const email = `e2e.user.${suffix}@example.com`;
  const phone = `017${suffix}`;
  const password = 'TestPass@123';

  await page.goto('/login', { waitUntil: 'load' });
  const reg = await page.evaluate(
    async ({ email: e, phone: p, password: pw }) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'E2E Customer', email: e, phone: p, password: pw }),
      });
      const json = await res.json().catch(() => null);
      return { status: res.status, token: json?.data?.accessToken as string | undefined };
    },
    { email, phone, password }
  );
  expect(reg.status).toBe(201);
  return { email, phone, password, accessToken: reg.token ?? '' };
}
