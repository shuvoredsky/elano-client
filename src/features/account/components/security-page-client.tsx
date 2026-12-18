'use client';

import { useState } from 'react';
import { Download, KeyRound, LogOut, ShieldAlert, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { QueryErrorState } from '@/components/common/query-error-state';
import { Form, FormError, FormPassword, SubmitButton } from '@/components/form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useChangePassword, useLoginHistory, useLogoutAll } from '@/features/auth/hooks';
import { changePasswordSchema, type ChangePasswordValues } from '@/features/auth/schemas';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/lib/api/api-error-class';
import { formatDateTime } from '@/lib/date';
import { UI_STRINGS } from '@/lib/i18n/strings';
import {
  useCustomerConsents,
  useDeleteCustomerAccount,
  useExportCustomerData,
  useUpdateConsents,
} from '../hooks';
import type { ConsentChannel, ConsentPurpose } from '../types';

const CONSENT_OPTIONS: Array<{
  channel: ConsentChannel;
  purpose: ConsentPurpose;
  label: string;
  description: string;
}> = [
  {
    channel: 'EMAIL',
    purpose: 'MARKETING',
    label: 'Email Marketing',
    description: 'Receive seasonal collections, offers, and store news by email.',
  },
  {
    channel: 'SMS',
    purpose: 'MARKETING',
    label: 'SMS Updates',
    description: 'Receive promotional alerts and flash sale notifications by SMS.',
  },
  {
    channel: 'WHATSAPP',
    purpose: 'MARKETING',
    label: 'WhatsApp Updates',
    description: 'Receive new arrival alerts and offers via WhatsApp.',
  },
  {
    channel: 'EMAIL',
    purpose: 'RECOVERY',
    label: 'Cart Reminder Emails',
    description: 'Receive reminders if you leave items in your bag.',
  },
  {
    channel: 'EMAIL',
    purpose: 'ANALYTICS',
    label: 'Personalization & Analytics',
    description: 'Allow us to improve recommendations based on store activity.',
  },
];

export function SecurityPageClient() {
  const changePassword = useChangePassword();
  const logoutAll = useLogoutAll();
  const loginHistoryQuery = useLoginHistory();
  const consentsQuery = useCustomerConsents();
  const updateConsents = useUpdateConsents();
  const exportData = useExportCustomerData();
  const deleteAccount = useDeleteCustomerAccount();

  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const form = useZodForm(changePasswordSchema, {
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const handlePasswordSubmit = async (values: ChangePasswordValues) => {
    form.clearFormError();
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && /current/i.test(err.message)) {
        form.setError('currentPassword', { type: 'server', message: err.message });
        form.focusField('currentPassword');
        void import('@/lib/notify').then(({ notify }) =>
          notify.error(err.message, { id: 'diano:change-pw-err' })
        );
        return;
      }
      form.applyServerErrors(err);
    }
  };

  const isConsentGranted = (channel: ConsentChannel, purpose: ConsentPurpose): boolean => {
    const match = consentsQuery.data?.find(
      (c) => c.channel === channel && c.purpose === purpose
    );
    return Boolean(match?.isGranted);
  };

  const handleToggleConsent = (
    channel: ConsentChannel,
    purpose: ConsentPurpose,
    nextGranted: boolean
  ) => {
    updateConsents.mutate([{ channel, purpose, isGranted: nextGranted }]);
  };

  return (
    <div className="space-y-8">
      {/* 1. Change Password */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="mb-5 flex items-start gap-3">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <h2 className="font-heading text-2xl font-medium text-foreground">Change Password</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Updating your password will sign out all active sessions for your security.
            </p>
          </div>
        </div>

        <Form form={form} onSubmit={handlePasswordSubmit} className="max-w-md space-y-4">
          <FormError message={form.formError} />

          <FormPassword<ChangePasswordValues>
            name="currentPassword"
            label="Current Password"
            autoComplete="current-password"
            required
          />

          <FormPassword<ChangePasswordValues>
            name="newPassword"
            label="New Password"
            autoComplete="new-password"
            hint="At least 8 characters with uppercase, lowercase, a number, and a special character."
            required
          />

          <FormPassword<ChangePasswordValues>
            name="confirmPassword"
            label="Confirm New Password"
            autoComplete="new-password"
            required
          />

          <SubmitButton pending={changePassword.isPending} pendingLabel="Updating...">
            Update Password
          </SubmitButton>
        </Form>
      </section>

      {/* 2. Active Sessions */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-medium text-foreground">Active Sessions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign out from all browsers and devices where your account is currently logged in.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLogoutAllOpen(true)}
          >
            <LogOut className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Sign Out of All Devices
          </Button>
        </div>
      </section>

      {/* 3. Recent Login History */}
      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="font-heading text-2xl font-medium text-foreground">Recent Login Activity</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your most recent sign-in attempts (shown in Asia/Dhaka time).
        </p>

        <div className="mt-5">
          {loginHistoryQuery.isLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : loginHistoryQuery.isError ? (
            <QueryErrorState
              message={UI_STRINGS.errors.genericErrorDescription}
              onRetry={() => void loginHistoryQuery.refetch()}
            />
          ) : (loginHistoryQuery.data?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No login activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {loginHistoryQuery.data!.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={entry.status === 'SUCCESS' ? 'secondary' : 'destructive'}
                        className="text-[11px]"
                      >
                        {entry.status}
                      </Badge>
                      {entry.device ? (
                        <span className="font-medium text-foreground">{entry.device}</span>
                      ) : null}
                      {entry.ip ? (
                        <span className="text-xs text-muted-foreground">IP: {entry.ip}</span>
                      ) : null}
                    </div>
                    {entry.userAgent ? (
                      <p className="line-clamp-1 max-w-xl text-xs text-muted-foreground">
                        {entry.userAgent}
                      </p>
                    ) : null}
                  </div>
                  {entry.createdAt ? (
                    <time dateTime={entry.createdAt} className="text-xs text-muted-foreground">
                      {formatDateTime(entry.createdAt)}
                    </time>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 4. Privacy & Communication Consents */}
      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="font-heading text-2xl font-medium text-foreground">
          Privacy &amp; Communication Preferences
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose how you would like us to communicate with you.
        </p>

        <div className="mt-5">
          {consentsQuery.isLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : consentsQuery.isError ? (
            <QueryErrorState
              message={UI_STRINGS.errors.genericErrorDescription}
              onRetry={() => void consentsQuery.refetch()}
            />
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {CONSENT_OPTIONS.map((opt) => {
                const granted = isConsentGranted(opt.channel, opt.purpose);
                const inputId = `consent-${opt.channel}-${opt.purpose}`;
                return (
                  <li
                    key={inputId}
                    className="flex items-start justify-between gap-4 px-4 py-3.5"
                  >
                    <label htmlFor={inputId} className="cursor-pointer space-y-0.5">
                      <span className="block text-sm font-medium text-foreground">{opt.label}</span>
                      <span className="block text-xs text-muted-foreground">
                        {opt.description}
                      </span>
                    </label>
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={granted}
                      disabled={updateConsents.isPending}
                      onChange={(e) =>
                        handleToggleConsent(opt.channel, opt.purpose, e.target.checked)
                      }
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-input accent-primary"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* 5. Data Export & Account Deletion */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-medium text-foreground">
              Your Data &amp; Account
            </h2>
            <p className="text-sm text-muted-foreground">
              Download a copy of your account data or permanently delete and anonymize your account.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={exportData.isPending}
            onClick={() => exportData.mutate()}
          >
            <Download className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{exportData.isPending ? 'Preparing export...' : 'Download My Data (JSON)'}</span>
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Delete My Account</span>
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={logoutAllOpen}
        onOpenChange={setLogoutAllOpen}
        title="Sign Out of All Devices"
        description="This will end your session on this browser and every other device where you are signed in."
        confirmLabel="Sign Out Everywhere"
        destructive
        pending={logoutAll.isPending}
        onConfirm={async () => {
          await logoutAll.mutateAsync();
          setLogoutAllOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Your Account"
        description="This action cannot be undone. Your personal details will be permanently anonymized and all active sessions will be terminated."
        confirmLabel="Permanently Delete Account"
        destructive
        requireTypedPhrase="DELETE"
        pending={deleteAccount.isPending}
        onConfirm={async () => {
          await deleteAccount.mutateAsync();
          setDeleteOpen(false);
        }}
      />
    </div>
  );
}
