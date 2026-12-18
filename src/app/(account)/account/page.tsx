import type { Metadata } from 'next';
import { ProfilePageClient } from '@/features/account/components/profile-page-client';

export const metadata: Metadata = {
  title: 'My Profile',
  robots: { index: false, follow: false },
};

export default function AccountProfilePage() {
  return <ProfilePageClient />;
}
