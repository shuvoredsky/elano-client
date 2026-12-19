import type { Metadata } from 'next';
import { NotificationsPageClient } from '@/features/notifications/components/notifications-page-client';

export const metadata: Metadata = {
  title: 'Notifications',
  robots: { index: false, follow: false },
};

export default function AccountNotificationsPage() {
  return <NotificationsPageClient />;
}
