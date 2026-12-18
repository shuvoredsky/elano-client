'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, Truck } from 'lucide-react';
import {
  Form,
  FormError,
  FormInput,
  FormPassword,
  SubmitButton,
} from '@/components/form';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/lib/api/api-error-class';
import { safeReturnTo } from '@/lib/auth/safe-return-to';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useLogin, useSession } from '../hooks';
import { loginSchema, type LoginValues } from '../schemas';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnToParam = searchParams.get('returnTo');
  const destination = safeReturnTo(returnToParam);

  const { status } = useSession();
  const loginMutation = useLogin(returnToParam);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useZodForm(loginSchema, {
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(destination);
    }
  }, [status, destination, router]);

  const handleSubmit = async (values: LoginValues) => {
    setServerError(null);
    form.clearFormError();
    try {
      await loginMutation.mutateAsync(values);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          const msg = 'Invalid email or password.';
          setServerError(msg);
          void import('@/lib/notify').then(({ notify }) =>
            notify.error(msg, { id: 'diano:auth-login-err' })
          );
          return;
        }
        if (err.status === 403 && err.message) {
          setServerError(err.message);
          void import('@/lib/notify').then(({ notify }) =>
            notify.error(err.message, { id: 'diano:auth-login-err' })
          );
          return;
        }
        if (err.status === 429) {
          const msg = UI_STRINGS.errors.rateLimited;
          setServerError(msg);
          void import('@/lib/notify').then(({ notify }) =>
            notify.error(msg, { id: 'diano:auth-login-err' })
          );
          return;
        }
      }
      form.applyServerErrors(err);
    }
  };

  const registerHref = returnToParam
    ? `/register?returnTo=${encodeURIComponent(destination)}`
    : '/register';

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Account Access</span>
          <span>
            Don&apos;t have an account?{' '}
            <Link
              href={registerHref}
              className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
            >
              Sign Up
            </Link>
          </span>
        </div>
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Welcome Back
        </h1>
        <p className="text-sm text-muted-foreground">
          Sign in with your email and password to access your account.
        </p>
      </div>

      <Form form={form} onSubmit={handleSubmit} className="space-y-4">
        <FormError message={serverError ?? form.formError} />

        <FormInput<LoginValues>
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />

        <div className="space-y-1.5">
          <FormPassword<LoginValues>
            name="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <SubmitButton
          size="lg"
          pending={loginMutation.isPending}
          pendingLabel="Signing in..."
          className="w-full"
        >
          Sign In
        </SubmitButton>
      </Form>

      <div className="grid grid-cols-2 gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span>Cash on Delivery</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span>SSLCOMMERZ Protected</span>
        </div>
      </div>
    </div>
  );
}
