'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { clearUserScopedQueries } from '@/features/auth/hooks';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/stores/auth-store';
import {
  createCustomerAddress,
  deleteCustomerAccount,
  deleteCustomerAddress,
  exportCustomerData,
  fetchCustomerAddresses,
  fetchCustomerConsents,
  fetchCustomerProfile,
  updateCustomerAddress,
  updateCustomerConsents,
  updateCustomerProfile,
} from './api';
import type { ConsentPreferenceDto, CustomerProfileDto } from './types';

export const accountKeys = {
  all: ['account'] as const,
  profile: () => ['account', 'profile'] as const,
  addresses: () => ['account', 'addresses'] as const,
  consents: () => ['account', 'consents'] as const,
};

export function useCustomerProfile() {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: accountKeys.profile(),
    queryFn: fetchCustomerProfile,
    enabled: status === 'authenticated',
    staleTime: 60_000,
  });
}

export function useUpdateCustomerProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { silent: true },
    mutationFn: updateCustomerProfile,
    onSuccess: (updated: CustomerProfileDto) => {
      queryClient.setQueryData(accountKeys.profile(), updated);
      const current = useAuthStore.getState();
      if (current.accessToken) {
        current.setSession(current.accessToken, {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          phone: updated.phone,
        });
      }
      void import('@/lib/notify').then(({ notify }) =>
        notify.success('Profile updated.', { id: 'diano:profile-save' })
      );
    },
  });
}

export function useCustomerAddresses() {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: accountKeys.addresses(),
    queryFn: fetchCustomerAddresses,
    enabled: status === 'authenticated',
    staleTime: 60_000,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: createCustomerAddress,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.addresses() });
      const { notify } = await import('@/lib/notify');
      notify.success('Address saved.', { id: 'diano:addr-create' });
    },
  });
}

export function useUpdateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({
      addressId,
      data,
    }: {
      addressId: string;
      data: Parameters<typeof updateCustomerAddress>[1];
    }) => updateCustomerAddress(addressId, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.addresses() });
      const { notify } = await import('@/lib/notify');
      notify.success('Address updated.', { id: 'diano:addr-update' });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: deleteCustomerAddress,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.addresses() });
      const { notify } = await import('@/lib/notify');
      notify.success('Address removed.', { id: 'diano:addr-delete' });
    },
    onError: async (error) => {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(error), { id: 'diano:addr-delete-err' });
    },
  });
}

export function useCustomerConsents() {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: accountKeys.consents(),
    queryFn: fetchCustomerConsents,
    enabled: status === 'authenticated',
    staleTime: 60_000,
  });
}

export function useUpdateConsents() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (consents: ConsentPreferenceDto[]) => updateCustomerConsents(consents),
    onSuccess: async (updated) => {
      queryClient.setQueryData(accountKeys.consents(), updated);
      const { notify } = await import('@/lib/notify');
      notify.success('Privacy preferences updated.', { id: 'diano:consents-save' });
    },
    onError: async (error) => {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(error), { id: 'diano:consents-err' });
    },
  });
}

export function useExportCustomerData() {
  return useMutation({
    meta: { silent: true },
    mutationFn: exportCustomerData,
    onSuccess: async (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `diano-account-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      const { notify } = await import('@/lib/notify');
      notify.success('Your account data export has been downloaded.', { id: 'diano:data-export' });
    },
    onError: async (error) => {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(error), { id: 'diano:data-export-err' });
    },
  });
}

export function useDeleteCustomerAccount() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    meta: { silent: true },
    mutationFn: deleteCustomerAccount,
    onSuccess: async () => {
      clearSession();
      clearUserScopedQueries(queryClient);
      const { notify } = await import('@/lib/notify');
      notify.success('Your account has been deleted.', { id: 'diano:delete-account' });
      router.replace('/');
    },
    onError: async (error) => {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(error), { id: 'diano:delete-account-err' });
    },
  });
}
