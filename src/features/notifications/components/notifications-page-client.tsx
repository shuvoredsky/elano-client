'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { QueryErrorState } from '@/components/common/query-error-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime } from '@/lib/date';
import { mapApiErrorToUserMessage } from '@/lib/errors';
import { useCustomerRealtime } from '@/lib/realtime/use-customer-realtime';
import {
  notificationKeys,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../hooks';

const PAGE_SIZE = 15;

export function NotificationsPageClient() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const query = useNotifications(page, PAGE_SIZE);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  // Lazy Socket.IO strictly scoped to /account/notifications (Decision 7)
  useCustomerRealtime({
    onNotification: (event) => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      if (event.summary) {
        void import('@/lib/notify').then(({ notify }) =>
          notify.info(event.summary!, { id: `diano:rt-notif-${event.id}` })
        );
      }
    },
  });

  if (query.isLoading) {
    return (
      <div className="space-y-4" aria-label="Loading notifications">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-24 w-full rounded-md" />
        <Skeleton className="h-24 w-full rounded-md" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <QueryErrorState
        message={mapApiErrorToUserMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const items = query.data?.items ?? [];
  const pag = query.data?.pagination;

  const handleMarkRead = async (id: string) => {
    try {
      await markRead.mutateAsync(id);
    } catch (err) {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(err), { id: 'diano:notif-read-err' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead.mutateAsync();
    } catch (err) {
      const { notify } = await import('@/lib/notify');
      notify.error(mapApiErrorToUserMessage(err), { id: 'diano:notif-read-all-err' });
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card p-6 sm:p-10">
        <EmptyState
          icon={<Bell className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />}
          title="No notifications yet"
          description="Order updates and important account notices will appear here."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-medium text-foreground">Notifications</h2>
          <p className="text-sm text-muted-foreground">
            {pag ? `${pag.unreadCount} unread` : null}
          </p>
        </div>

        {pag && pag.unreadCount > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={markAllRead.isPending}
            onClick={() => void handleMarkAllRead()}
          >
            <CheckCheck className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Mark all as read</span>
          </Button>
        ) : null}
      </div>

      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={`rounded-md border p-4 transition-colors ${
              item.isRead
                ? 'border-border bg-card'
                : 'border-primary/40 bg-surface/60'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!item.isRead ? (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-primary"
                      aria-label="Unread"
                    />
                  ) : null}
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                </div>
                {item.message ? (
                  <p className="text-sm text-muted-foreground">{item.message}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
              </div>

              {!item.isRead ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={markRead.isPending}
                  onClick={() => void handleMarkRead(item.id)}
                  className="shrink-0"
                >
                  <Check className="mr-1 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Mark read</span>
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {pag && pag.totalPages > 1 ? (
        <nav
          aria-label="Notifications pagination"
          className="flex items-center justify-between border-t border-border pt-4"
        >
          <p className="text-xs text-muted-foreground">
            Page {pag.page} of {pag.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pag.page <= 1 || query.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pag.page >= pag.totalPages || query.isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
