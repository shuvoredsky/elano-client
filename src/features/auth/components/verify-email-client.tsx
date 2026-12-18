'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { verifyEmailRequest } from '../api';

type VerifyState = 'loading' | 'success' | 'error' | 'missing';

export function VerifyEmailClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const attemptedTokenRef = useRef<string | null>(null);

  const [state, setState] = useState<VerifyState>(token ? 'loading' : 'missing');
  const [errorMessage, setErrorMessage] = useState<string>(
    'This verification link is invalid or has expired.'
  );

  useEffect(() => {
    if (!token) return;
    // Prevent duplicate API calls under React 19 Strict Mode
    if (attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;

    verifyEmailRequest(token)
      .then(() => {
        setState('success');
        void import('@/lib/notify').then(({ notify }) =>
          notify.success('Email verified successfully!', { id: 'diano:verify-email' })
        );
      })
      .catch((err: unknown) => {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'This verification link is invalid or has expired.';
        setErrorMessage(msg);
        setState('error');
      });
  }, [token]);

  if (state === 'loading') {
    return (
      <div className="space-y-4 rounded-md border border-border bg-card p-8 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-foreground" aria-hidden="true" />
        <h1 className="font-heading text-2xl font-medium text-foreground">
          Verifying Your Email
        </h1>
        <p className="text-sm text-muted-foreground">Please wait a moment…</p>
      </div>
    );
  }

  if (state === 'success') {
    return (
      <div className="space-y-6 rounded-md border border-border bg-card p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-medium text-foreground">Email Verified</h1>
          <p className="text-sm text-muted-foreground">
            Your email address has been verified. You can now sign in or continue shopping.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/login" className={buttonVariants({ variant: 'default' })}>
            Sign In
          </Link>
          <Link href="/products" className={buttonVariants({ variant: 'outline' })}>
            Explore Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-md border border-border bg-card p-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-medium text-foreground">
          Verification Link Invalid
        </h1>
        <p className="text-sm text-muted-foreground">
          {state === 'missing'
            ? 'No verification token was provided in this link.'
            : errorMessage}
        </p>
      </div>
      <Link href="/login" className={buttonVariants({ variant: 'default' })}>
        Go to Sign In
      </Link>
    </div>
  );
}
