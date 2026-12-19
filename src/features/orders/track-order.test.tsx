import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiError } from '@/lib/api/api-error-class';
import { TrackOrderClient } from './components/track-order-client';

const mockTrackOrder = vi.fn();

vi.mock('./api', () => ({
  trackOrderRequest: (...args: unknown[]) => mockTrackOrder(...args),
}));

describe('TrackOrderClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays server tracking details for a valid order', async () => {
    mockTrackOrder.mockResolvedValue({
      orderNumber: 'DN-261219-00001',
      status: 'SHIPPED',
      placedAt: '2026-12-19T04:00:00Z',
      itemCount: 2,
      totalAmount: '1560.00',
      shippingDistrict: 'Dhaka',
    });

    render(<TrackOrderClient />);

    fireEvent.change(screen.getByLabelText(/Order Number/i), {
      target: { value: 'DN-261219-00001' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), {
      target: { value: '01712345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Track Order/i }));

    await waitFor(() => {
      expect(screen.getByText('DN-261219-00001')).toBeInTheDocument();
    });
    expect(screen.getByText('Shipped')).toBeInTheDocument();
    expect(screen.getByText('Dhaka')).toBeInTheDocument();
    expect(screen.getByText('৳1,560')).toBeInTheDocument();
  });

  it('shows a neutral non-enumerating message on 404', async () => {
    mockTrackOrder.mockRejectedValue(
      new ApiError({
        status: 404,
        message: 'No order found matching the provided order number and phone',
      })
    );

    render(<TrackOrderClient />);

    fireEvent.change(screen.getByLabelText(/Order Number/i), {
      target: { value: 'DN-999999-99999' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), {
      target: { value: '01712345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Track Order/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /could not find an order matching that order number and phone number/i
      );
    });
  });

  it('shows a clear 429 rate-limit message with retry-after seconds', async () => {
    mockTrackOrder.mockRejectedValue(
      new ApiError({
        status: 429,
        message: 'Too many tracking requests',
        details: { retryAfter: '45' },
      })
    );

    render(<TrackOrderClient />);

    fireEvent.change(screen.getByLabelText(/Order Number/i), {
      target: { value: 'DN-261219-00001' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), {
      target: { value: '01712345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Track Order/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/wait about 45 seconds/i);
    });
  });
});
