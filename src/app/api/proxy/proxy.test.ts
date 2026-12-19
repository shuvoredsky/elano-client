import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server-config', () => ({
  getServerConfig: () => ({ API_BASE_URL: 'http://localhost:5000' }),
}));

import { GET, POST } from './[...path]/route';

describe('BFF /api/proxy/[...path] security hardening', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('blocks /admin/*, /internal/*, /users/* and path traversal with 404', async () => {
    for (const segments of [
      ['admin', 'orders'],
      ['internal', 'jobs'],
      ['users', 'me'],
      ['products', '..', 'admin'],
    ]) {
      const req = new NextRequest(`http://localhost:3000/api/proxy/${segments.join('/')}`);
      const res = await GET(req, { params: Promise.resolve({ path: segments }) });
      expect(res.status).toBe(404);
      expect(fetchMock).not.toHaveBeenCalled();
    }
  });

  it('blocks cross-site mutating requests with 403', async () => {
    const req = new NextRequest('http://localhost:3000/api/proxy/cart/items', {
      method: 'POST',
      headers: {
        Origin: 'https://evil.example.com',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ variantId: 'v1', quantity: 1 }),
    });
    const res = await POST(req, { params: Promise.resolve({ path: ['cart', 'items'] }) });
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('strips spoofed guestSecretToken on POST /orders, injects cookie value, and never forwards Origin', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { id: 'ord-1' } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const req = new NextRequest('http://localhost:3000/api/proxy/orders', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost:3000',
        'Content-Type': 'application/json',
        'Idempotency-Key': 'idem-key-12345678',
        Cookie: 'diano_checkout_secret=real-server-cookie-secret',
      },
      body: JSON.stringify({
        checkoutSessionId: 'sess-1',
        guestSecretToken: 'spoofed-client-token',
      }),
    });

    const res = await POST(req, { params: Promise.resolve({ path: ['orders'] }) });
    expect(res.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const forwardedHeaders = init.headers as Headers;
    expect(forwardedHeaders.get('origin')).toBeNull();
    expect(forwardedHeaders.get('idempotency-key')).toBe('idem-key-12345678');

    const sentBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sentBody.guestSecretToken).toBe('real-server-cookie-secret');
  });

  it('strips spoofed guestToken on POST /payments/initiate and injects cookie value', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { gatewayUrl: 'https://sandbox.sslcommerz.com/pay' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const req = new NextRequest('http://localhost:3000/api/proxy/payments/initiate', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost:3000',
        'Content-Type': 'application/json',
        Cookie: 'diano_checkout_secret=real-pay-secret',
      },
      body: JSON.stringify({
        orderId: 'ord-1',
        guestToken: 'spoofed-guest-token',
      }),
    });

    const res = await POST(req, { params: Promise.resolve({ path: ['payments', 'initiate'] }) });
    expect(res.status).toBe(200);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const sentBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sentBody.guestToken).toBe('real-pay-secret');
  });
});
