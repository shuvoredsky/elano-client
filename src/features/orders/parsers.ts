import { isSafeUrl } from '@/lib/security/url';
import type {
  OrderDto,
  OrderItemDto,
  OrderNoteDto,
  OrderPaymentDto,
  OrderPaymentMethod,
  OrderPaymentStatus,
  OrdersListResponseDto,
  OrderStatus,
  OrderStatusHistoryDto,
  OrderTrackResultDto,
  ReturnReasonDto,
  ReturnRequestDto,
  ReturnRequestStatus,
} from './types';

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
  'REFUNDED',
]);

const VALID_PAYMENT_STATUSES = new Set<OrderPaymentStatus>([
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'PAID',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
  'PARTIALLY_REFUNDED',
]);

const VALID_RETURN_STATUSES = new Set<ReturnRequestStatus>([
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'ITEM_RECEIVED',
  'RECEIVED',
  'INSPECTED',
  'REFUNDED',
  'REPLACED',
  'CANCELLED',
]);

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return fallback;
}

function asNullableString(val: unknown): string | null {
  if (typeof val === 'string' && val.trim().length > 0) return val;
  return null;
}

function asNumber(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeStatus(raw: unknown): OrderStatus {
  const s = asString(raw).toUpperCase() as OrderStatus;
  return VALID_ORDER_STATUSES.has(s) ? s : 'PENDING';
}

function normalizePaymentStatus(raw: unknown): OrderPaymentStatus {
  const s = asString(raw).toUpperCase() as OrderPaymentStatus;
  return VALID_PAYMENT_STATUSES.has(s) ? s : 'PENDING';
}

function normalizePaymentMethod(raw: unknown): OrderPaymentMethod {
  return asString(raw).toUpperCase() === 'SSLCOMMERZ' ? 'SSLCOMMERZ' : 'COD';
}

function normalizeReturnStatus(raw: unknown): ReturnRequestStatus {
  const s = asString(raw).toUpperCase() as ReturnRequestStatus;
  return VALID_RETURN_STATUSES.has(s) ? s : 'REQUESTED';
}

function normalizeThumb(raw: unknown): string | null {
  const s = asNullableString(raw);
  if (!s) return null;
  if (s.startsWith('/uploads/')) {
    return process.env.NODE_ENV !== 'production' ? `http://localhost:5000${s}` : null;
  }
  return isSafeUrl(s) ? s : null;
}

function parseOrderItem(raw: unknown): OrderItemDto | null {
  const r = asRecord(raw);
  if (!r) return null;
  const id = asString(r.id);
  if (!id) return null;
  return {
    id,
    variantId: asNullableString(r.variantId),
    productId: asNullableString(r.productId),
    productName: asString(r.productName ?? r.name, 'Product Item'),
    sku: asString(r.sku),
    quantity: Math.max(1, Math.trunc(asNumber(r.quantity, 1))),
    unitPrice: asString(r.unitPrice ?? r.price, '0.00'),
    lineTotal: asString(r.lineTotal ?? r.totalPrice, '0.00'),
    thumbnailUrl: normalizeThumb(r.thumbnailUrl ?? r.imageUrl),
  };
}

function parseStatusHistory(raw: unknown): OrderStatusHistoryDto[] {
  if (!Array.isArray(raw)) return [];
  const out: OrderStatusHistoryDto[] = [];
  for (const entry of raw) {
    const r = asRecord(entry);
    if (!r) continue;
    const id = asString(r.id);
    if (!id) continue;
    out.push({
      id,
      fromStatus: r.fromStatus ? normalizeStatus(r.fromStatus) : null,
      toStatus: normalizeStatus(r.toStatus ?? r.status),
      note: asNullableString(r.note),
      createdAt: asString(r.createdAt),
    });
  }
  return out;
}

function parsePayments(raw: unknown): OrderPaymentDto[] {
  if (!Array.isArray(raw)) return [];
  const out: OrderPaymentDto[] = [];
  for (const entry of raw) {
    const r = asRecord(entry);
    if (!r) continue;
    const id = asString(r.id);
    if (!id) continue;
    out.push({
      id,
      provider: normalizePaymentMethod(r.provider),
      status: normalizePaymentStatus(r.status),
      amount: asString(r.amount, '0.00'),
      currency: asString(r.currency, 'BDT'),
      transactionId: asNullableString(r.transactionId),
      paidAt: asNullableString(r.paidAt),
      createdAt: asString(r.createdAt),
    });
  }
  return out;
}

function parseOrderNotes(raw: unknown): OrderNoteDto[] {
  if (!Array.isArray(raw)) return [];
  const out: OrderNoteDto[] = [];
  for (const entry of raw) {
    const r = asRecord(entry);
    if (!r) continue;
    if (r.isCustomerVisible !== true) continue;
    const id = asString(r.id);
    const note = asString(r.note);
    if (!id || !note) continue;
    out.push({
      id,
      note,
      isCustomerVisible: true,
      createdAt: asString(r.createdAt),
    });
  }
  return out;
}

export function parseOrder(raw: unknown): OrderDto {
  const r = asRecord(raw);
  if (!r || !asString(r.id)) {
    throw new Error('Invalid order payload');
  }
  const shippingRec = asRecord(r.shippingAddressSnapshot);
  const customerRec = asRecord(r.customerSnapshot);
  const rawItems = Array.isArray(r.items) ? r.items : [];
  const items: OrderItemDto[] = [];
  for (const item of rawItems) {
    const parsed = parseOrderItem(item);
    if (parsed) items.push(parsed);
  }

  return {
    id: asString(r.id),
    orderNumber: asString(r.orderNumber),
    status: normalizeStatus(r.status),
    subtotal: asString(r.subtotal, '0.00'),
    discountTotal: asString(r.discountTotal, '0.00'),
    shippingTotal: asString(r.shippingTotal, '0.00'),
    taxTotal: asString(r.taxTotal, '0.00'),
    grandTotal: asString(r.grandTotal, '0.00'),
    paymentStatus: normalizePaymentStatus(r.paymentStatus),
    paymentMethod: normalizePaymentMethod(r.paymentMethod),
    shippingMethodName: asNullableString(
      r.shippingMethodName ?? asRecord(r.deliveryMethod)?.name ?? shippingRec?.deliveryMethodName
    ),
    shippingAddressSnapshot: {
      address: asString(shippingRec?.address),
      district: asString(shippingRec?.district),
      area: asString(shippingRec?.area),
      zoneName: asNullableString(shippingRec?.zoneName),
    },
    customerSnapshot: {
      name: asString(customerRec?.name),
      phone: asString(customerRec?.phone),
      email: asNullableString(customerRec?.email),
      isGuest: Boolean(customerRec?.isGuest),
    },
    notes: asNullableString(r.notes),
    items,
    statusHistory: parseStatusHistory(r.statusHistory),
    orderNotes: parseOrderNotes(r.orderNotes),
    payments: parsePayments(r.payments),
    placedAt: asString(r.placedAt ?? r.createdAt),
    deliveredAt: asNullableString(r.deliveredAt),
    cancelledAt: asNullableString(r.cancelledAt),
    createdAt: asString(r.createdAt ?? r.placedAt),
  };
}

export function parseOrdersListResponse(envelope: unknown): OrdersListResponseDto {
  const root = asRecord(envelope);
  const rawList = Array.isArray(root?.data)
    ? root.data
    : Array.isArray(asRecord(root?.data)?.items)
      ? (asRecord(root?.data)?.items as unknown[])
      : [];

  const items: OrderDto[] = [];
  for (const row of rawList) {
    try {
      items.push(parseOrder(row));
    } catch {
      // Skip malformed entry safely
    }
  }

  const metaRec = asRecord(root?.meta) ?? asRecord(root?.pagination) ?? {};
  const page = Math.max(1, Math.trunc(asNumber(metaRec.page, 1)));
  const limit = Math.max(1, Math.trunc(asNumber(metaRec.limit, 20)));
  const totalItems = Math.max(0, Math.trunc(asNumber(metaRec.totalItems ?? metaRec.total, items.length)));
  const totalPages = Math.max(1, Math.trunc(asNumber(metaRec.totalPages, Math.ceil(totalItems / limit) || 1)));

  return {
    items,
    meta: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: typeof metaRec.hasNextPage === 'boolean' ? metaRec.hasNextPage : page < totalPages,
      hasPrevPage: typeof metaRec.hasPrevPage === 'boolean' ? metaRec.hasPrevPage : page > 1,
    },
  };
}

export function parseOrderTrackResult(raw: unknown): OrderTrackResultDto {
  const r = asRecord(raw);
  if (!r || !asString(r.orderNumber)) {
    throw new Error('Invalid order tracking response');
  }
  return {
    orderNumber: asString(r.orderNumber),
    status: normalizeStatus(r.status),
    placedAt: asString(r.placedAt),
    itemCount: Math.max(0, Math.trunc(asNumber(r.itemCount, 0))),
    totalAmount: asString(r.totalAmount, '0.00'),
    shippingDistrict: asString(r.shippingDistrict),
  };
}

export function parseReturnReasons(raw: unknown): ReturnReasonDto[] {
  if (!Array.isArray(raw)) return [];
  const out: ReturnReasonDto[] = [];
  for (const item of raw) {
    const r = asRecord(item);
    if (!r) continue;
    const id = asString(r.id);
    const label = asString(r.label ?? r.name);
    if (!id || !label) continue;
    out.push({
      id,
      code: asString(r.code, id),
      label,
      description: asNullableString(r.description),
    });
  }
  return out;
}

export function parseReturnRequest(raw: unknown): ReturnRequestDto | null {
  const r = asRecord(raw);
  if (!r) return null;
  const id = asString(r.id);
  const orderId = asString(r.orderId);
  if (!id || !orderId) return null;
  const rawItems = Array.isArray(r.items) ? r.items : [];
  const items = rawItems
    .map((entry) => {
      const ir = asRecord(entry);
      if (!ir) return null;
      return {
        id: asString(ir.id),
        orderItemId: asString(ir.orderItemId),
        quantity: Math.max(1, Math.trunc(asNumber(ir.quantity, 1))),
        condition: asNullableString(ir.condition),
        action: asNullableString(ir.action),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null && Boolean(x.orderItemId));

  return {
    id,
    returnNumber: asString(r.returnNumber, id),
    orderId,
    status: normalizeReturnStatus(r.status),
    customerNote: asNullableString(r.customerNote),
    staffNote: asNullableString(r.staffNote),
    items,
    createdAt: asString(r.createdAt),
  };
}

export function parseReturnRequestsList(raw: unknown): ReturnRequestDto[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => parseReturnRequest(entry))
    .filter((x): x is ReturnRequestDto => x !== null);
}

/**
 * Matches backend `orders.service.ts:426-430` (`canCustomerCancel`):
 * Customers can strictly cancel their own active COD orders in PENDING status.
 */
export function canCustomerCancelOrder(order: Pick<OrderDto, 'status' | 'paymentMethod'>): boolean {
  return order.status === 'PENDING' && order.paymentMethod === 'COD';
}

/**
 * Matches backend `returns.service.ts:47`:
 * Returns can only be requested for DELIVERED orders.
 */
export function canRequestOrderReturn(order: Pick<OrderDto, 'status'>): boolean {
  return order.status === 'DELIVERED';
}

/**
 * Pending SSLCOMMERZ orders may re-initiate payment via POST /payments/initiate.
 */
export function canCompleteOnlinePayment(
  order: Pick<OrderDto, 'status' | 'paymentMethod' | 'paymentStatus'>
): boolean {
  if (order.paymentMethod !== 'SSLCOMMERZ') return false;
  if (order.status === 'CANCELLED' || order.status === 'REFUNDED' || order.status === 'RETURNED') {
    return false;
  }
  return (
    order.paymentStatus === 'PENDING' ||
    order.paymentStatus === 'FAILED' ||
    order.paymentStatus === 'CANCELLED'
  );
}

export interface StatusMeta {
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
}

export function getOrderStatusMeta(status: OrderStatus): StatusMeta {
  switch (status) {
    case 'PENDING':
      return { label: 'Pending', variant: 'secondary' };
    case 'CONFIRMED':
      return { label: 'Confirmed', variant: 'default' };
    case 'PROCESSING':
      return { label: 'Processing', variant: 'secondary' };
    case 'PACKED':
      return { label: 'Packed', variant: 'secondary' };
    case 'SHIPPED':
      return { label: 'Shipped', variant: 'default' };
    case 'DELIVERED':
      return { label: 'Delivered', variant: 'default' };
    case 'CANCELLED':
      return { label: 'Cancelled', variant: 'destructive' };
    case 'RETURNED':
      return { label: 'Returned', variant: 'outline' };
    case 'REFUNDED':
      return { label: 'Refunded', variant: 'outline' };
  }
}

export function getPaymentStatusMeta(status: OrderPaymentStatus): StatusMeta {
  switch (status) {
    case 'COMPLETED':
    case 'PAID':
      return { label: 'Paid', variant: 'default' };
    case 'PENDING':
    case 'PROCESSING':
      return { label: 'Payment Pending', variant: 'secondary' };
    case 'FAILED':
      return { label: 'Payment Failed', variant: 'destructive' };
    case 'CANCELLED':
      return { label: 'Payment Cancelled', variant: 'destructive' };
    case 'REFUNDED':
      return { label: 'Refunded', variant: 'outline' };
    case 'PARTIALLY_REFUNDED':
      return { label: 'Partially Refunded', variant: 'outline' };
  }
}

export function getReturnStatusMeta(status: ReturnRequestStatus): StatusMeta {
  switch (status) {
    case 'REQUESTED':
      return { label: 'Requested', variant: 'secondary' };
    case 'APPROVED':
      return { label: 'Approved', variant: 'default' };
    case 'REJECTED':
      return { label: 'Rejected', variant: 'destructive' };
    case 'ITEM_RECEIVED':
    case 'RECEIVED':
      return { label: 'Item Received', variant: 'secondary' };
    case 'INSPECTED':
      return { label: 'Inspected', variant: 'secondary' };
    case 'REFUNDED':
      return { label: 'Refunded', variant: 'default' };
    case 'REPLACED':
      return { label: 'Replaced', variant: 'default' };
    case 'CANCELLED':
      return { label: 'Cancelled', variant: 'outline' };
  }
}
