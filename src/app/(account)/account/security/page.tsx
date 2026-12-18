import type { Metadata } from 'next';
import { SecurityPageClient } from '@/features/account/components/security-page-client';

export const metadata: Metadata = {
  title: 'Security & Privacy',
  robots: { index: false, follow: false },
};

export default function AccountSecurityPage() {
  return <SecurityPageClient />;
}
