import type { Metadata } from 'next';
import { OrdersListClient } from '@/features/orders/components/orders-list-client';

export const metadata: Metadata = {
  title: 'My Orders',
  robots: { index: false, follow: false },
};

export default function AccountOrdersPage() {
  return <OrdersListClient />;
}
