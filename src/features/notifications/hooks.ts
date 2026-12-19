'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth-store';
import {
  fetchNotifications,
  markAllNotificationsReadRequest,
  markNotificationReadRequest,
} from './api';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (page: number, limit: number) => ['notifications', 'list', page, limit] as const,
};

export function useNotifications(page = 1, limit = 15) {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: notificationKeys.list(page, limit),
    queryFn: () => fetchNotifications(page, limit),
    enabled: status === 'authenticated',
    staleTime: 15_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: markNotificationReadRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      const { notify } = await import('@/lib/notify');
      notify.success('Notification marked as read.', { id: 'diano:notif-read' });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: markAllNotificationsReadRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      const { notify } = await import('@/lib/notify');
      notify.success('All notifications marked as read.', { id: 'diano:notif-read-all' });
    },
  });
}
