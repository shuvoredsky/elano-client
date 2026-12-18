import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Skeleton } from '@/components/ui/skeleton';
import { VerifyEmailClient } from '@/features/auth/components/verify-email-client';

export const metadata: Metadata = {
  title: 'Verify Email',
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 rounded-md border border-border bg-card p-8">
          <Skeleton className="mx-auto h-10 w-10 rounded-full" />
          <Skeleton className="mx-auto h-7 w-48" />
        </div>
      }
    >
      <VerifyEmailClient />
    </Suspense>
  );
}
