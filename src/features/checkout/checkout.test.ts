import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/api-error-class';
import { classifyCheckoutError } from './errors';
import { IdempotencyKeyManager } from './idempotency';
import {
  parseCheckoutSession,
  parsePaymentInitiate,
  parsePaymentStatus,
  parsePlacedOrder,
  parseShippingMethods,
} from './schemas';

describe('IdempotencyKeyManager', () => {
  it('reuses the exact same UUID for retries with identical fingerprint and rotates on edit or reset', () => {
    const mgr = new IdempotencyKeyManager();
    const fp1 = 'sess-1|Dhaka|STD-DHK|COD|note';
    const k1 = mgr.getKey(fp1);
    const k2 = mgr.getKey(fp1);
    expect(k1).toBe(k2);

    const fp2 = 'sess-1|Chattogram|STD-OUT|COD|note';
    const k3 = mgr.getKey(fp2);
    expect(k3).not.toBe(k1);

    mgr.reset();
    const k4 = mgr.getKey(fp2);
    expect(k4).not.toBe(k3);
  });
});

describe('classifyCheckoutError', () => {
  it('classifies coupon, session expiry, out-of-stock, price-changed, idempotency, and 401 errors', () => {
    expect(
      classifyCheckoutError(new ApiError({ status: 400, message: 'Coupon has expired' })).kind
    ).toBe('COUPON_ERROR');
    expect(
      classifyCheckoutError(new ApiError({ status: 400, message: 'Minimum spend of 1000 required' })).kind
    ).toBe('COUPON_ERROR');
    expect(
      classifyCheckoutError(new ApiError({ status: 400, message: 'Checkout session expired' })).kind
    ).toBe('SESSION_EXPIRED');
    expect(
      classifyCheckoutError(new ApiError({ status: 400, message: 'Variant is out of stock' })).kind
    ).toBe('OUT_OF_STOCK');
    expect(
      classifyCheckoutError(new ApiError({ status: 409, message: 'Item price changed' })).kind
    ).toBe('PRICE_CHANGED');
    expect(
      classifyCheckoutError(new ApiError({ status: 409, message: 'Idempotency key conflict' })).kind
    ).toBe('IDEMPOTENCY_CONFLICT');
    expect(
      classifyCheckoutError(new ApiError({ status: 401, message: 'Unauthorized' })).kind
    ).toBe('AUTH_EXPIRED');
  });
});

describe('checkout boundary parsers (real captured shapes)', () => {
  it('parses real shipping methods and checkout session summary', () => {
    const methods = parseShippingMethods([
      {
        zoneId: 'zone-inside-dhaka',
        zoneName: 'Inside Dhaka',
        methodId: 'm1',
        methodName: 'Standard Home Delivery - Inside Dhaka',
        methodCode: 'STD-DHK',
        baseCharge: '60.00',
        calculatedCharge: '60.00',
        isFreeShipping: false,
        estimatedDays: '24-48 hours',
      },
    ]);
    expect(methods).toHaveLength(1);
    expect(methods[0]?.methodCode).toBe('STD-DHK');

    const session = parseCheckoutSession({
      sessionId: 'chk_123',
      status: 'ACTIVE',
      isGuest: true,
      expiresAt: '2026-12-19T00:00:00.000Z',
      lastActivityAt: '2026-12-18T22:00:00.000Z',
      lastCompletedStep: 'SHIPPING_INFO',
      items: [
        {
          variantId: 'v1',
          name: 'Size 30',
          sku: 'SKU-1',
          price: '2520.00',
          quantity: 1,
          lineTotal: '2520.00',
          thumbnailUrl: null,
        },
      ],
      customerInfo: null,
      shippingAddress: null,
      deliveryMethod: { code: 'STD-DHK', name: 'Inside Dhaka', estimatedDays: '24-48 hours' },
      paymentMethod: { selected: 'COD', availableProviders: ['COD', 'SSLCOMMERZ'] },
      totals: {
        subtotal: '2520.00',
        shippingCharge: '60.00',
        discount: '0.00',
        tax: '0.00',
        grandTotal: '2580.00',
      },
    });
    expect(session?.totals.grandTotal).toBe('2580.00');
  });

  it('rejects non-https gatewayUrl in payment initiate and parses payment status & order', () => {
    expect(
      parsePaymentInitiate({
        paymentId: 'p1',
        transactionId: 'TX1',
        gatewayUrl: 'http://insecure.example.com/pay',
      })
    ).toBeNull();

    expect(
      parsePaymentInitiate({
        paymentId: 'p1',
        transactionId: 'TX1',
        gatewayUrl: 'https://sandbox.sslcommerz.com/EasyCheckOut/test',
      })?.transactionId
    ).toBe('TX1');

    expect(
      parsePlacedOrder({
        id: 'ord_1',
        orderNumber: 'ORD-2026-0001',
        status: 'PENDING',
        paymentStatus: 'PENDING',
        paymentMethod: 'COD',
        subtotal: '2520.00',
        shippingCharge: '60.00',
        discount: '0.00',
        tax: '0.00',
        grandTotal: '2580.00',
        createdAt: '2026-12-19T00:00:00.000Z',
      })?.orderNumber
    ).toBe('ORD-2026-0001');

    expect(
      parsePaymentStatus({
        orderId: 'ord_1',
        orderStatus: 'CONFIRMED',
        paymentStatus: 'PAID',
        payments: [],
      })?.paymentStatus
    ).toBe('PAID');
  });
});
