'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { MailCheck, ShieldCheck, Truck } from 'lucide-react';
import {
  Form,
  FormError,
  FormInput,
  FormPassword,
  SubmitButton,
} from '@/components/form';
import { buttonVariants } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/lib/api/api-error-class';
import { safeReturnTo } from '@/lib/auth/safe-return-to';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useRegister, useSession } from '../hooks';
import { registerSchema, type RegisterValues } from '../schemas';

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnToParam = searchParams.get('returnTo');
  const destination = safeReturnTo(returnToParam);

  const { status } = useSession();
  const registerMutation = useRegister();
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const form = useZodForm(registerSchema, {
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  // Redirect already-authenticated visitors unless they initiated registration on this page
  useEffect(() => {
    if (
      status === 'authenticated' &&
      !registeredEmail &&
      !registerMutation.isPending &&
      !registerMutation.isSuccess
    ) {
      router.replace(destination);
    }
  }, [
    status,
    registeredEmail,
    registerMutation.isPending,
    registerMutation.isSuccess,
    destination,
    router,
  ]);

  const handleSubmit = async (values: RegisterValues) => {
    setServerError(null);
    form.clearFormError();
    try {
      await registerMutation.mutateAsync({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
      });
      setRegisteredEmail(values.email);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          const isPhone = /phone/i.test(err.message);
          const field = isPhone ? 'phone' : 'email';
          form.setError(field, { type: 'server', message: err.message });
          form.focusField(field);
          void import('@/lib/notify').then(({ notify }) =>
            notify.error(err.message, { id: 'diano:auth-register-err' })
          );
          return;
        }
        if (err.status === 429) {
          const msg = UI_STRINGS.errors.rateLimited;
          setServerError(msg);
          void import('@/lib/notify').then(({ notify }) =>
            notify.error(msg, { id: 'diano:auth-register-err' })
          );
          return;
        }
      }
      form.applyServerErrors(err);
    }
  };

  if (registeredEmail) {
    return (
      <div className="space-y-6 rounded-md border border-border bg-card p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground">
          <MailCheck className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-medium text-foreground">
            Check Your Email
          </h1>
          <p className="text-sm text-muted-foreground">
            We&apos;ve sent a verification link to{' '}
            <span className="font-medium text-foreground">{registeredEmail}</span>. Please open it
            within 24 hours to verify your email address.
          </p>
          <p className="text-xs text-muted-foreground">
            Your account is ready — you can continue browsing and shopping right away.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href={destination === '/' ? '/account' : destination} className={buttonVariants({ variant: 'default' })}>
            Go to My Account
          </Link>
          <Link href="/products" className={buttonVariants({ variant: 'outline' })}>
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const loginHref = returnToParam
    ? `/login?returnTo=${encodeURIComponent(destination)}`
    : '/login';

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>New Customer</span>
          <span>
            Already have an account?{' '}
            <Link
              href={loginHref}
              className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
            >
              Sign In
            </Link>
          </span>
        </div>
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Create Your Account
        </h1>
        <p className="text-sm text-muted-foreground">
          Join to save your wishlist, manage addresses, and check out faster.
        </p>
      </div>

      <Form form={form} onSubmit={handleSubmit} className="space-y-4">
        <FormError message={serverError ?? form.formError} />

        <FormInput<RegisterValues>
          name="name"
          label="Full Name"
          type="text"
          autoComplete="name"
          placeholder="Your full name"
          required
        />

        <FormInput<RegisterValues>
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />

        <FormInput<RegisterValues>
          name="phone"
          label="Phone number (optional)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="017XXXXXXXX"
          hint="Bangladeshi mobile number (e.g. 017XXXXXXXX or +88017XXXXXXXX)."
        />

        <FormPassword<RegisterValues>
          name="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="At least 8 characters with uppercase, lowercase, a number, and a special character."
          required
        />

        <FormPassword<RegisterValues>
          name="confirmPassword"
          label="Confirm Password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
        />

        <SubmitButton
          size="lg"
          pending={registerMutation.isPending}
          pendingLabel="Creating account..."
          className="w-full"
        >
          Create Account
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
