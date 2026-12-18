import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error-class';
import { classifyCheckoutError } from './errors';
import { IdempotencyKeyManager } from './idempotency';
import { PaymentResultClient } from './components/payment-result-client';

const mockSearchParams = vi.fn<() => URLSearchParams>();

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams(),
}));

const mockFetchPaymentStatus = vi.fn();
const mockInitiatePaymentRequest = vi.fn();

vi.mock('./api', () => ({
  fetchPaymentStatus: (...args: unknown[]) => mockFetchPaymentStatus(...args),
  initiatePaymentRequest: (...args: unknown[]) => mockInitiatePaymentRequest(...args),
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('Checkout edge cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('IdempotencyKeyManager retry & reset behavior', () => {
    it('reuses exact key on network retry, rotates on input edit, and rotates on reset', () => {
      const mgr = new IdempotencyKeyManager();
      const fp1 = 'sess-1|Nadia|01711111111|Dhaka|STD-DHK|COD|1260.00';
      const firstAttemptKey = mgr.getKey(fp1);
      // Simulated retry after network timeout with identical checkout inputs
      const retryKey = mgr.getKey(fp1);
      expect(retryKey).toBe(firstAttemptKey);

      // Customer changes delivery method -> fingerprint changes -> new key
      const fp2 = 'sess-1|Nadia|01711111111|Dhaka|STD-OUT|COD|1320.00';
      const editedKey = mgr.getKey(fp2);
      expect(editedKey).not.toBe(firstAttemptKey);

      // Explicit reset after 409 idempotency conflict or session expiry
      mgr.reset();
      const postResetKey = mgr.getKey(fp2);
      expect(postResetKey).not.toBe(editedKey);
    });
  });

  describe('classifyCheckoutError', () => {
    it('classifies 401 as AUTH_EXPIRED', () => {
      const err = new ApiError({ status: 401, message: 'Unauthorized', code: 'UNAUTHORIZED' });
      expect(classifyCheckoutError(err).kind).toBe('AUTH_EXPIRED');
    });

    it('classifies expired checkout session as SESSION_EXPIRED', () => {
      const err = new ApiError({
        status: 410,
        message: 'Checkout session has expired',
        code: 'SESSION_EXPIRED',
      });
      expect(classifyCheckoutError(err).kind).toBe('SESSION_EXPIRED');
    });

    it('classifies 409 idempotency mismatch as IDEMPOTENCY_CONFLICT', () => {
      const err = new ApiError({
        status: 409,
        message: 'Idempotency key already used with different payload',
        code: 'CONFLICT',
      });
      expect(classifyCheckoutError(err).kind).toBe('IDEMPOTENCY_CONFLICT');
    });

    it('classifies stock and price drift accurately', () => {
      const stockErr = new ApiError({
        status: 409,
        message: 'Insufficient stock for Cotton Panjabi',
        code: 'OUT_OF_STOCK',
      });
      expect(classifyCheckoutError(stockErr).kind).toBe('OUT_OF_STOCK');

      const priceErr = new ApiError({
        status: 409,
        message: 'Item price changed since session creation',
        code: 'PRICE_CHANGED',
      });
      expect(classifyCheckoutError(priceErr).kind).toBe('PRICE_CHANGED');
    });

    it('classifies coupon errors at submit time as COUPON_ERROR', () => {
      const couponErr = new ApiError({
        status: 400,
        message: 'Coupon minimum spend not met',
        code: 'BAD_REQUEST',
      });
      expect(classifyCheckoutError(couponErr).kind).toBe('COUPON_ERROR');
    });
  });

  describe('PaymentResultClient security: never trusts URL ?status= param', () => {
    it('renders Payment Failed when URL claims ?status=success but server says FAILED', async () => {
      mockSearchParams.mockReturnValue(new URLSearchParams('orderId=ord-tamper-1&status=success'));
      mockFetchPaymentStatus.mockResolvedValue({
        orderId: 'ord-tamper-1',
        orderStatus: 'PENDING_PAYMENT',
        paymentStatus: 'FAILED',
        payments: [
          {
            id: 'pay-1',
            provider: 'SSLCOMMERZ',
            status: 'FAILED',
            amount: '1560.00',
            transactionId: 'TXN-123',
            failureReason: 'Card declined by issuer',
            createdAt: '2026-12-18T12:00:00Z',
          },
        ],
      });

      renderWithQuery(<PaymentResultClient />);

      await waitFor(() => {
        expect(screen.getByText('Payment Failed')).toBeInTheDocument();
      });
      expect(screen.queryByText('Payment Confirmed')).not.toBeInTheDocument();
      expect(screen.getByText('Card declined by issuer')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try Payment Again/i })).toBeInTheDocument();
    });

    it('renders Payment Verification Pending when URL claims ?status=success but server says PENDING', async () => {
      mockSearchParams.mockReturnValue(new URLSearchParams('orderId=ord-tamper-2&status=success'));
      mockFetchPaymentStatus.mockResolvedValue({
        orderId: 'ord-tamper-2',
        orderStatus: 'PENDING_PAYMENT',
        paymentStatus: 'PENDING',
        payments: [],
      });

      renderWithQuery(<PaymentResultClient />);

      await waitFor(() => {
        expect(screen.getByText('Payment Verification Pending')).toBeInTheDocument();
      });
      expect(screen.queryByText('Payment Confirmed')).not.toBeInTheDocument();
    });

    it('renders Payment Confirmed with Continue Shopping only (no Task 9 order links) when server says PAID', async () => {
      mockSearchParams.mockReturnValue(new URLSearchParams('orderId=ord-paid-1&status=failed'));
      mockFetchPaymentStatus.mockResolvedValue({
        orderId: 'ord-paid-1',
        orderStatus: 'CONFIRMED',
        paymentStatus: 'PAID',
        payments: [
          {
            id: 'pay-2',
            provider: 'SSLCOMMERZ',
            status: 'COMPLETED',
            amount: '1560.00',
            transactionId: 'TXN-PAID-99',
            failureReason: null,
            createdAt: '2026-12-18T12:05:00Z',
          },
        ],
      });

      renderWithQuery(<PaymentResultClient />);

      await waitFor(() => {
        expect(screen.getByText('Payment Confirmed')).toBeInTheDocument();
      });
      expect(screen.getByText('TXN-PAID-99')).toBeInTheDocument();
      const links = screen.getAllByRole('link');
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAttribute('href', '/products');
    });
  });
});
