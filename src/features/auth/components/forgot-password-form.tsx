'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { Form, FormError, FormInput, SubmitButton } from '@/components/form';
import { buttonVariants } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { useForgotPassword } from '../hooks';
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas';

const NEUTRAL_SUCCESS_MESSAGE =
  'If an account exists with that email address, we have sent a password reset link.';

export function ForgotPasswordForm() {
  const mutation = useForgotPassword();
  const [submitted, setSubmitted] = useState(false);

  const form = useZodForm(forgotPasswordSchema, {
    defaultValues: { email: '' },
  });

  const handleSubmit = async (values: ForgotPasswordValues) => {
    form.clearFormError();
    try {
      await mutation.mutateAsync(values.email);
      setSubmitted(true);
      const { notify } = await import('@/lib/notify');
      notify.success(NEUTRAL_SUCCESS_MESSAGE, { id: 'diano:auth-forgot' });
    } catch (err) {
      form.applyServerErrors(err);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-6 rounded-md border border-border bg-card p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground">
          <MailCheck className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-medium text-foreground">Check Your Email</h1>
          <p className="text-sm text-muted-foreground">{NEUTRAL_SUCCESS_MESSAGE}</p>
        </div>
        <Link href="/login" className={buttonVariants({ variant: 'default' })}>
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span>Back to Sign In</span>
        </Link>
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Forgot Password
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter the email address associated with your account and we&apos;ll send a reset link.
        </p>
      </div>

      <Form form={form} onSubmit={handleSubmit} className="space-y-4">
        <FormError message={form.formError} />

        <FormInput<ForgotPasswordValues>
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />

        <SubmitButton
          size="lg"
          pending={mutation.isPending}
          pendingLabel="Sending link..."
          className="w-full"
        >
          Send Reset Link
        </SubmitButton>
      </Form>
    </div>
  );
}
