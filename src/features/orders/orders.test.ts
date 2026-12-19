import { describe, it, expect } from 'vitest';
import {
  canCompleteOnlinePayment,
  canCustomerCancelOrder,
  canRequestOrderReturn,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  parseOrder,
  parseOrdersListResponse,
  parseOrderTrackResult,
} from './parsers';

describe('Orders parsers and eligibility rules', () => {
  it('parses paginated orders response and preserves Decimal strings', () => {
    const res = parseOrdersListResponse({
      success: true,
      data: [
        {
          id: 'ord-1',
          orderNumber: 'DN-261219-00001',
          status: 'PENDING',
          subtotal: '1500.00',
          discountTotal: '0.00',
          shippingTotal: '60.00',
          taxTotal: '0.00',
          grandTotal: '1560.00',
          paymentStatus: 'PENDING',
          paymentMethod: 'COD',
          shippingAddressSnapshot: { address: 'House 1', district: 'Dhaka', area: 'Banani' },
          customerSnapshot: { name: 'Nadia', phone: '01712345678', isGuest: false },
          items: [
            {
              id: 'oi-1',
              variantId: 'var-1',
              productName: 'Cotton Panjabi',
              sku: 'PNJ-M',
              quantity: 2,
              unitPrice: '750.00',
              lineTotal: '1500.00',
            },
          ],
          statusHistory: [
            { id: 'sh-1', fromStatus: null, toStatus: 'PENDING', note: 'Order placed', createdAt: '2026-12-19T04:00:00Z' },
          ],
          orderNotes: [
            { id: 'n-1', note: 'Internal staff note', isCustomerVisible: false, createdAt: '2026-12-19T04:01:00Z' },
            { id: 'n-2', note: 'Visible to customer', isCustomerVisible: true, createdAt: '2026-12-19T04:02:00Z' },
          ],
          payments: [],
          placedAt: '2026-12-19T04:00:00Z',
        },
      ],
      meta: {
        page: 2,
        limit: 10,
        totalItems: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: true,
      },
    });

    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.grandTotal).toBe('1560.00');
    // Internal notes must be filtered out
    expect(res.items[0]?.orderNotes).toHaveLength(1);
    expect(res.items[0]?.orderNotes[0]?.note).toBe('Visible to customer');
    expect(res.meta).toEqual({
      page: 2,
      limit: 10,
      totalItems: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  it('enforces exact backend cancellation eligibility (PENDING + COD only)', () => {
    expect(canCustomerCancelOrder({ status: 'PENDING', paymentMethod: 'COD' })).toBe(true);
    expect(canCustomerCancelOrder({ status: 'CONFIRMED', paymentMethod: 'COD' })).toBe(false);
    expect(canCustomerCancelOrder({ status: 'PENDING', paymentMethod: 'SSLCOMMERZ' })).toBe(false);
    expect(canCustomerCancelOrder({ status: 'DELIVERED', paymentMethod: 'COD' })).toBe(false);
  });

  it('enforces return & online payment completion eligibility accurately', () => {
    expect(canRequestOrderReturn({ status: 'DELIVERED' })).toBe(true);
    expect(canRequestOrderReturn({ status: 'SHIPPED' })).toBe(false);

    expect(
      canCompleteOnlinePayment({
        status: 'PENDING',
        paymentMethod: 'SSLCOMMERZ',
        paymentStatus: 'PENDING',
      })
    ).toBe(true);
    expect(
      canCompleteOnlinePayment({
        status: 'CANCELLED',
        paymentMethod: 'SSLCOMMERZ',
        paymentStatus: 'PENDING',
      })
    ).toBe(false);
    expect(
      canCompleteOnlinePayment({
        status: 'CONFIRMED',
        paymentMethod: 'SSLCOMMERZ',
        paymentStatus: 'COMPLETED',
      })
    ).toBe(false);
    expect(
      canCompleteOnlinePayment({
        status: 'PENDING',
        paymentMethod: 'COD',
        paymentStatus: 'PENDING',
      })
    ).toBe(false);
  });

  it('maps statuses and parses public tracking result', () => {
    expect(getOrderStatusMeta('DELIVERED').label).toBe('Delivered');
    expect(getPaymentStatusMeta('COMPLETED').label).toBe('Paid');

    const tracked = parseOrderTrackResult({
      orderNumber: 'DN-261219-00001',
      status: 'SHIPPED',
      placedAt: '2026-12-19T04:00:00Z',
      itemCount: 3,
      totalAmount: '2560.00',
      shippingDistrict: 'Dhaka',
    });
    expect(tracked.status).toBe('SHIPPED');
    expect(tracked.totalAmount).toBe('2560.00');
    expect(() => parseOrder({})).toThrow();
  });
});
