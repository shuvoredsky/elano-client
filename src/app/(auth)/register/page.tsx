import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Skeleton } from '@/components/ui/skeleton';
import { RegisterForm } from '@/features/auth/components/register-form';
import { getPublishedLegalLinks } from '@/features/cms/api';
import { LegalNoticeLinks } from '@/features/cms/components/legal-notice-links';

export const metadata: Metadata = {
  title: 'Create Account',
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const legalLinks = await getPublishedLegalLinks();

  return (
    <>
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        }
      >
        <RegisterForm />
      </Suspense>
      <LegalNoticeLinks links={legalLinks} />
    </>
  );
}
