'use client';

import { useEffect, useRef } from 'react';
import type {
  RealtimeNotificationEvent,
  RealtimeOrderStatusEvent,
  RealtimePaymentStatusEvent,
} from '@/features/notifications/types';
import { useAuthStore } from '@/stores/auth-store';

export interface CustomerRealtimeOptions {
  enabled?: boolean;
  onOrderStatus?: (event: RealtimeOrderStatusEvent) => void;
  onPaymentStatus?: (event: RealtimePaymentStatusEvent) => void;
  onNotification?: (event: RealtimeNotificationEvent) => void;
}

const MAX_SEEN_IDS = 100;

function resolveSocketOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_SOCKET_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (process.env.NODE_ENV !== 'production') {
    return 'http://localhost:5000';
  }
  return null;
}

/**
 * Strictly scoped, lazily loaded Socket.IO hook (Decision 7).
 * Mount ONLY on `/account/orders/[id]` and `/account/notifications`.
 * - Dynamically imports `socket.io-client` so public routes never download it.
 * - Passes in-memory access token via Socket.IO `auth` handshake (never URL/storage).
 * - Re-auths at most once on token expiry, then gives up quietly.
 * - Dedupes events by `event.id` and disconnects on unmount or logout.
 */
export function useCustomerRealtime(options: CustomerRealtimeOptions) {
  const { enabled = true, onOrderStatus, onPaymentStatus, onNotification } = options;
  const authStatus = useAuthStore((s) => s.status);
  const accessToken = useAuthStore((s) => s.accessToken);

  const callbacksRef = useRef({ onOrderStatus, onPaymentStatus, onNotification });
  useEffect(() => {
    callbacksRef.current = { onOrderStatus, onPaymentStatus, onNotification };
  }, [onOrderStatus, onPaymentStatus, onNotification]);

  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!enabled || authStatus !== 'authenticated' || !accessToken) {
      return;
    }

    const origin = resolveSocketOrigin();
    if (!origin) return;

    let cancelled = false;
    let retriedAuth = false;
    let socketInstance: { disconnect: () => void; close: () => void } | null = null;

    const recordAndCheckDuplicate = (id: unknown): boolean => {
      if (typeof id !== 'string' || !id) return false;
      const seen = seenIdsRef.current;
      if (seen.has(id)) return true;
      if (seen.size >= MAX_SEEN_IDS) {
        const first = seen.values().next().value;
        if (first) seen.delete(first);
      }
      seen.add(id);
      return false;
    };

    void import('socket.io-client').then(({ io }) => {
      if (cancelled) return;

      const socket = io(origin, {
        path: '/socket.io',
        auth: { token: accessToken },
        withCredentials: true,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000,
      });

      socketInstance = socket;

      socket.on('order:status', (payload: RealtimeOrderStatusEvent) => {
        if (recordAndCheckDuplicate(payload?.id)) return;
        callbacksRef.current.onOrderStatus?.(payload);
      });

      socket.on('payment:status', (payload: RealtimePaymentStatusEvent) => {
        if (recordAndCheckDuplicate(payload?.id)) return;
        callbacksRef.current.onPaymentStatus?.(payload);
      });

      socket.on('notification:new', (payload: RealtimeNotificationEvent) => {
        if (recordAndCheckDuplicate(payload?.id)) return;
        callbacksRef.current.onNotification?.(payload);
      });

      socket.on('connect_error', (err: Error) => {
        const msg = err?.message || '';
        if (/auth|token|expired|revoked/i.test(msg)) {
          if (retriedAuth) {
            socket.disconnect();
            return;
          }
          retriedAuth = true;
          void useAuthStore
            .getState()
            .restoreSession()
            .then(() => {
              const refreshedToken = useAuthStore.getState().accessToken;
              if (!refreshedToken || cancelled) {
                socket.disconnect();
                return;
              }
              socket.auth = { token: refreshedToken };
              socket.connect();
            })
            .catch(() => {
              socket.disconnect();
            });
        }
      });
    });

    return () => {
      cancelled = true;
      if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
      }
    };
  }, [enabled, authStatus, accessToken]);
}
