export interface NotificationItemDto {
  id: string;
  title: string;
  message: string;
  template: string | null;
  channel: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsPaginationMeta {
  page: number;
  limit: number;
  total: number;
  unreadCount: number;
  totalPages: number;
}

export interface NotificationsListResponseDto {
  items: NotificationItemDto[];
  pagination: NotificationsPaginationMeta;
}

export interface RealtimeEventBase {
  id: string;
  type: string;
  summary?: string;
  timestamp?: string;
}

export interface RealtimeOrderStatusEvent extends RealtimeEventBase {
  type: 'order:status';
  orderNumber?: string;
  status?: string;
}

export interface RealtimePaymentStatusEvent extends RealtimeEventBase {
  type: 'payment:status';
  paymentId?: string;
  status?: string;
}

export interface RealtimeNotificationEvent extends RealtimeEventBase {
  type: 'notification:new';
  notificationId?: string;
  template?: string;
}
