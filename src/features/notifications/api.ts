import { ApiError } from '@/lib/api/api-error-class';
import { getAccessToken } from '@/lib/api/token-store';
import type { NotificationItemDto, NotificationsListResponseDto } from './types';

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNumber(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function parseNotificationItem(raw: unknown): NotificationItemDto | null {
  const r = asRecord(raw);
  if (!r) return null;
  const id = asString(r.id);
  if (!id) return null;

  const payloadRec = asRecord(r.payload) ?? asRecord(r.data);
  const title =
    asString(r.title) ||
    asString(r.subject) ||
    asString(payloadRec?.title) ||
    'Notification';
  const message =
    asString(r.message) ||
    asString(r.body) ||
    asString(r.summary) ||
    asString(payloadRec?.message) ||
    '';

  const readAt = typeof r.readAt === 'string' && r.readAt.length > 0 ? r.readAt : null;
  const isRead = typeof r.isRead === 'boolean' ? r.isRead : Boolean(readAt);

  return {
    id,
    title,
    message,
    template: typeof r.template === 'string' ? r.template : null,
    channel: asString(r.channel, 'IN_APP'),
    isRead,
    readAt,
    createdAt: asString(r.createdAt),
  };
}

async function notificationsRequest(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`/api/proxy${path}`, {
      credentials: 'include',
      ...init,
      headers,
    });
  } catch {
    throw new ApiError({
      status: 0,
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
  }

  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    throw new ApiError({
      status: res.status,
      message: typeof json?.message === 'string' ? json.message : 'Request failed',
      code: typeof json?.code === 'string' ? json.code : undefined,
    });
  }

  return json ?? {};
}

export async function fetchNotifications(page = 1, limit = 15): Promise<NotificationsListResponseDto> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const json = await notificationsRequest(`/notifications?${params.toString()}`, { method: 'GET' });
  const rawList = Array.isArray(json.data) ? json.data : [];
  const items = rawList
    .map(parseNotificationItem)
    .filter((x): x is NotificationItemDto => x !== null);

  // Real backend returns top-level `pagination` with `unreadCount`
  const pag = asRecord(json.pagination) ?? {};
  const total = Math.max(0, Math.trunc(asNumber(pag.total, items.length)));
  const totalPages = Math.max(1, Math.trunc(asNumber(pag.totalPages, Math.ceil(total / limit) || 1)));

  return {
    items,
    pagination: {
      page: Math.max(1, Math.trunc(asNumber(pag.page, page))),
      limit: Math.max(1, Math.trunc(asNumber(pag.limit, limit))),
      total,
      unreadCount: Math.max(0, Math.trunc(asNumber(pag.unreadCount, 0))),
      totalPages,
    },
  };
}

export async function markNotificationReadRequest(id: string): Promise<void> {
  await notificationsRequest(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function markAllNotificationsReadRequest(): Promise<number> {
  const json = await notificationsRequest('/notifications/read-all', {
    method: 'PATCH',
  });
  return Math.max(0, Math.trunc(asNumber(json.count, 0)));
}
