export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED'
  | 'REFUNDED';

export type OrderPaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type OrderPaymentMethod = 'COD' | 'SSLCOMMERZ';

export interface OrderItemDto {
  id: string;
  variantId: string | null;
  productId: string | null;
  productName: string;
  sku: string;
  quantity: number;
  /** Server-provided Decimal string. Never compute on client. */
  unitPrice: string;
  /** Server-provided Decimal string. Never compute on client. */
  lineTotal: string;
  thumbnailUrl: string | null;
}

export interface OrderStatusHistoryDto {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface OrderPaymentDto {
  id: string;
  provider: OrderPaymentMethod;
  status: OrderPaymentStatus;
  amount: string;
  currency: string;
  transactionId: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface OrderNoteDto {
  id: string;
  note: string;
  isCustomerVisible: boolean;
  createdAt: string;
}

export interface OrderShippingAddressSnapshotDto {
  address: string;
  district: string;
  area: string;
  zoneName?: string | null;
}

export interface OrderCustomerSnapshotDto {
  name: string;
  phone: string;
  email?: string | null;
  isGuest: boolean;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  /** All money values are server-provided Decimal strings. */
  subtotal: string;
  discountTotal: string;
  shippingTotal: string;
  taxTotal: string;
  grandTotal: string;
  paymentStatus: OrderPaymentStatus;
  paymentMethod: OrderPaymentMethod;
  shippingMethodName: string | null;
  shippingAddressSnapshot: OrderShippingAddressSnapshotDto;
  customerSnapshot: OrderCustomerSnapshotDto;
  notes: string | null;
  items: OrderItemDto[];
  statusHistory: OrderStatusHistoryDto[];
  orderNotes: OrderNoteDto[];
  payments: OrderPaymentDto[];
  placedAt: string;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface OrdersPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface OrdersListResponseDto {
  items: OrderDto[];
  meta: OrdersPaginationMeta;
}

export interface OrderTrackResultDto {
  orderNumber: string;
  status: OrderStatus;
  placedAt: string;
  itemCount: number;
  /** Server-provided Decimal string. */
  totalAmount: string;
  shippingDistrict: string;
}

export type ReturnRequestStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'ITEM_RECEIVED'
  | 'RECEIVED'
  | 'INSPECTED'
  | 'REFUNDED'
  | 'REPLACED'
  | 'CANCELLED';

export interface ReturnReasonDto {
  id: string;
  code: string;
  label: string;
  description: string | null;
}

export interface ReturnRequestItemDto {
  id: string;
  orderItemId: string;
  quantity: number;
  condition?: string | null;
  action?: string | null;
}

export interface ReturnRequestDto {
  id: string;
  returnNumber: string;
  orderId: string;
  status: ReturnRequestStatus;
  customerNote: string | null;
  staffNote: string | null;
  items: ReturnRequestItemDto[];
  createdAt: string;
}
