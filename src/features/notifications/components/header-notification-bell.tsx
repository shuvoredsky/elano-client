'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';

const THROTTLE_MS = 60_000;
let lastUnreadFetchAt = 0;

/**
 * Lightweight header notification bell (Decision 7).
 * - Never mounts or fetches for guests.
 * - Uses a tiny native fetch (`page=1&limit=1`) to read `pagination.unreadCount`.
 * - Throttled to at most once per 60s across route changes, plus refreshed on window focus.
 * - No React Query, no Zod, no Socket.IO in the header bundle.
 */
export function HeaderNotificationBell() {
  const pathname = usePathname();
  const authStatus = useAuthStore((s) => s.status);
  const accessToken = useAuthStore((s) => s.accessToken);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !accessToken) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    const loadUnread = (force = false) => {
      const now = Date.now();
      if (!force && now - lastUnreadFetchAt < THROTTLE_MS) {
        return;
      }
      lastUnreadFetchAt = now;
      fetch('/api/proxy/notifications?page=1&limit=1', {
        credentials: 'include',
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { pagination?: { unreadCount?: unknown } } | null) => {
          if (!active || !json) return;
          const count = Number(json.pagination?.unreadCount ?? 0);
          if (Number.isFinite(count) && count >= 0) {
            setUnreadCount(Math.trunc(count));
          }
        })
        .catch(() => {
          // Passive header badge fails silently
        });
    };

    loadUnread(false);
    const onFocus = () => loadUnread(true);
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      controller.abort();
      window.removeEventListener('focus', onFocus);
    };
  }, [authStatus, accessToken, pathname]);

  if (authStatus !== 'authenticated') {
    return null;
  }

  return (
    <Link
      href="/account/notifications"
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-surface hover:text-foreground sm:h-9 sm:w-9"
    >
      <Bell className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
      {unreadCount > 0 ? (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
