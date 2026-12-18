'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Form, FormError, FormPassword, SubmitButton } from '@/components/form';
import { buttonVariants } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/lib/api/api-error-class';
import { useResetPassword } from '../hooks';
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas';

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const mutation = useResetPassword();
  const [completed, setCompleted] = useState(false);
  const [tokenInvalid, setTokenInvalid] = useState(false);

  const form = useZodForm(resetPasswordSchema, {
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  if (!token || tokenInvalid) {
    return (
      <div className="space-y-6 rounded-md border border-border bg-card p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-medium text-foreground">
            Reset Link Invalid or Expired
          </h1>
          <p className="text-sm text-muted-foreground">
            This password reset link is missing, already used, or has expired. Please request a new
            one.
          </p>
        </div>
        <Link href="/forgot-password" className={buttonVariants({ variant: 'default' })}>
          Request New Reset Link
        </Link>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="space-y-6 rounded-md border border-border bg-card p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-medium text-foreground">Password Updated</h1>
          <p className="text-sm text-muted-foreground">
            Your password has been reset and existing sessions have been signed out. You can now
            sign in with your new password.
          </p>
        </div>
        <Link href="/login" className={buttonVariants({ variant: 'default' })}>
          Sign In
        </Link>
      </div>
    );
  }

  const handleSubmit = async (values: ResetPasswordValues) => {
    form.clearFormError();
    try {
      await mutation.mutateAsync({ token, newPassword: values.newPassword });
      setCompleted(true);
      const { notify } = await import('@/lib/notify');
      notify.success('Your password has been reset. Please sign in.', { id: 'diano:auth-reset' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && /token|expired|invalid/i.test(err.message)) {
        setTokenInvalid(true);
        const { notify } = await import('@/lib/notify');
        notify.error(err.message, { id: 'diano:auth-reset-err' });
        return;
      }
      form.applyServerErrors(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Set New Password
        </h1>
        <p className="text-sm text-muted-foreground">
          Choose a strong new password for your account.
        </p>
      </div>

      <Form form={form} onSubmit={handleSubmit} className="space-y-4">
        <FormError message={form.formError} />

        <FormPassword<ResetPasswordValues>
          name="newPassword"
          label="New Password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="At least 8 characters with uppercase, lowercase, a number, and a special character."
          required
        />

        <FormPassword<ResetPasswordValues>
          name="confirmPassword"
          label="Confirm New Password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          required
        />

        <SubmitButton
          size="lg"
          pending={mutation.isPending}
          pendingLabel="Resetting password..."
          className="w-full"
        >
          Reset Password
        </SubmitButton>
      </Form>
    </div>
  );
}
