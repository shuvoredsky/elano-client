import type { Metadata } from 'next';
import { AddressesPageClient } from '@/features/account/components/addresses-page-client';

export const metadata: Metadata = {
  title: 'Saved Addresses',
  robots: { index: false, follow: false },
};

export default function AccountAddressesPage() {
  return <AddressesPageClient />;
}
