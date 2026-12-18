'use client';

import { useEffect } from 'react';
import { Form, FormError, FormField, FormInput, SubmitButton } from '@/components/form';
import { QueryErrorState } from '@/components/common/query-error-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/lib/api/api-error-class';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { useCustomerProfile, useUpdateCustomerProfile } from '../hooks';
import { profileFormSchema, type ProfileFormValues } from '../schemas';

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const match = iso.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : '';
}

export function ProfilePageClient() {
  const { data: profile, isLoading, isError, refetch } = useCustomerProfile();
  const updateProfile = useUpdateCustomerProfile();

  const form = useZodForm(profileFormSchema, {
    defaultValues: {
      name: '',
      phone: '',
      gender: '',
      dateOfBirth: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!profile) return;
    reset({
      name: profile.name ?? '',
      phone: profile.phone ?? '',
      gender: profile.gender ?? '',
      dateOfBirth: toDateInputValue(profile.dateOfBirth),
    });
  }, [profile, reset]);

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-md border border-border bg-card p-6">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <QueryErrorState
        message={UI_STRINGS.errors.genericErrorDescription}
        onRetry={() => void refetch()}
      />
    );
  }

  const handleSubmit = async (values: ProfileFormValues) => {
    form.clearFormError();
    try {
      await updateProfile.mutateAsync({
        name: values.name,
        ...(values.phone ? { phone: values.phone } : {}),
        ...(values.gender ? { gender: values.gender } : {}),
        ...(values.dateOfBirth ? { dateOfBirth: values.dateOfBirth } : {}),
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        form.setError('phone', { type: 'server', message: err.message });
        form.focusField('phone');
        void import('@/lib/notify').then(({ notify }) =>
          notify.error(err.message, { id: 'diano:profile-err' })
        );
        return;
      }
      form.applyServerErrors(err);
    }
  };

  return (
    <div className="rounded-md border border-border bg-card p-6">
      <div className="mb-6 space-y-1">
        <h2 className="font-heading text-2xl font-medium text-foreground">Personal Information</h2>
        <p className="text-sm text-muted-foreground">
          Keep your contact details up to date for faster checkout and delivery updates.
        </p>
      </div>

      <Form form={form} onSubmit={handleSubmit} className="max-w-xl space-y-5">
        <FormError message={form.formError} />

        {/* Email is read-only per backend contract */}
        <div className="space-y-1.5">
          <Label htmlFor="profile-email">Email address</Label>
          <Input
            id="profile-email"
            type="email"
            value={profile.email}
            readOnly
            disabled
            className="bg-surface/60 text-muted-foreground"
          />
          <p className="text-xs text-muted-foreground">
            Your email address is used for sign-in and cannot be changed here.
          </p>
        </div>

        <FormInput<ProfileFormValues>
          name="name"
          label="Full Name"
          type="text"
          autoComplete="name"
          required
        />

        <FormInput<ProfileFormValues>
          name="phone"
          label="Phone Number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="017XXXXXXXX"
          hint="Bangladeshi mobile number (e.g. 017XXXXXXXX or +88017XXXXXXXX)."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField name="gender" label="Gender (optional)">
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                {...form.register('gender')}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none"
              >
                <option value="">Prefer not to say</option>
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other</option>
              </select>
            )}
          </FormField>

          <FormInput<ProfileFormValues>
            name="dateOfBirth"
            label="Date of Birth (optional)"
            type="date"
          />
        </div>

        <div className="pt-2">
          <SubmitButton
            pending={updateProfile.isPending}
            pendingLabel="Saving..."
            disabled={!form.formState.isDirty}
          >
            Save Changes
          </SubmitButton>
        </div>
      </Form>
    </div>
  );
}
