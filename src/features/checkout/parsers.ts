import { isSafeUrl } from '@/lib/security/url';
import type {
  CheckoutSessionDto,
  CheckoutStatus,
  PaymentInitiateResultDto,
  PaymentProvider,
  PaymentStatusDto,
  PlacedOrderDto,
  ShippingMethodOptionDto,
} from './types';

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
  return typeof val === 'string' && val.length > 0 ? val : null;
}

function normalizeClientMediaUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/')) {
    return process.env.NODE_ENV !== 'production' ? `http://localhost:5000${trimmed}` : null;
  }
  return isSafeUrl(trimmed) ? trimmed : null;
}

const VALID_CHECKOUT_STATUS = new Set<CheckoutStatus>([
  'ACTIVE',
  'ABANDONED',
  'RECOVERED',
  'CONVERTED',
  'EXPIRED',
]);

function normalizeProvider(raw: unknown): PaymentProvider | null {
  return raw === 'COD' || raw === 'SSLCOMMERZ' ? raw : null;
}

export function parseCheckoutSession(raw: unknown): CheckoutSessionDto | null {
  const r = asRecord(raw);
  if (!r || typeof r.sessionId !== 'string' || !r.sessionId) return null;
  const totalsRec = asRecord(r.totals);
  if (!totalsRec) return null;

  const rawStatus = asString(r.status, 'ACTIVE') as CheckoutStatus;
  const status: CheckoutStatus = VALID_CHECKOUT_STATUS.has(rawStatus) ? rawStatus : 'ACTIVE';

  const items = Array.isArray(r.items)
    ? r.items
        .map((entry) => {
          const ir = asRecord(entry);
          if (!ir || typeof ir.variantId !== 'string') return null;
          const qty = typeof ir.quantity === 'number' ? Math.trunc(ir.quantity) : Number(ir.quantity);
          if (!Number.isFinite(qty) || qty < 1) return null;
          return {
            variantId: ir.variantId,
            name: asString(ir.name, 'Product Item'),
            sku: asString(ir.sku),
            price: asString(ir.price, '0.00'),
            quantity: qty,
            lineTotal: asString(ir.lineTotal, '0.00'),
            thumbnailUrl: normalizeClientMediaUrl(asNullableString(ir.thumbnailUrl)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : [];

  const custRec = asRecord(r.customerInfo);
  const shipRec = asRecord(r.shippingAddress);
  const delRec = asRecord(r.deliveryMethod);
  const payRec = asRecord(r.paymentMethod);

  const availRaw = Array.isArray(payRec?.availableProviders) ? payRec.availableProviders : [];
  const availableProviders = availRaw.filter(
    (p): p is PaymentProvider => p === 'COD' || p === 'SSLCOMMERZ'
  );

  return {
    sessionId: r.sessionId,
    status,
    isGuest: typeof r.isGuest === 'boolean' ? r.isGuest : true,
    expiresAt: asString(r.expiresAt),
    lastActivityAt: asString(r.lastActivityAt),
    lastCompletedStep: asNullableString(r.lastCompletedStep),
    items,
    customerInfo:
      custRec && typeof custRec.name === 'string' && typeof custRec.phone === 'string'
        ? {
            name: custRec.name,
            phone: custRec.phone,
            email: typeof custRec.email === 'string' ? custRec.email : undefined,
            consentForRecovery:
              typeof custRec.consentForRecovery === 'boolean'
                ? custRec.consentForRecovery
                : undefined,
          }
        : null,
    shippingAddress:
      shipRec &&
      typeof shipRec.address === 'string' &&
      typeof shipRec.district === 'string' &&
      typeof shipRec.area === 'string'
        ? {
            address: shipRec.address,
            district: shipRec.district,
            area: shipRec.area,
            zoneName: typeof shipRec.zoneName === 'string' ? shipRec.zoneName : undefined,
          }
        : null,
    deliveryMethod:
      delRec && typeof delRec.code === 'string' && typeof delRec.name === 'string'
        ? {
            code: delRec.code,
            name: delRec.name,
            estimatedDays:
              typeof delRec.estimatedDays === 'string' ? delRec.estimatedDays : undefined,
          }
        : null,
    paymentMethod: {
      selected: normalizeProvider(payRec?.selected),
      availableProviders:
        availableProviders.length > 0 ? availableProviders : ['COD', 'SSLCOMMERZ'],
    },
    totals: {
      subtotal: asString(totalsRec.subtotal, '0.00'),
      shippingCharge: asString(totalsRec.shippingCharge, '0.00'),
      discount: asString(totalsRec.discount, '0.00'),
      tax: asString(totalsRec.tax, '0.00'),
      grandTotal: asString(totalsRec.grandTotal, '0.00'),
    },
  };
}

export function parseShippingMethods(raw: unknown): ShippingMethodOptionDto[] {
  if (!Array.isArray(raw)) return [];
  const out: ShippingMethodOptionDto[] = [];
  for (const item of raw) {
    const r = asRecord(item);
    if (!r || typeof r.methodId !== 'string' || typeof r.methodCode !== 'string') continue;
    out.push({
      zoneId: asString(r.zoneId),
      zoneName: asString(r.zoneName),
      methodId: r.methodId,
      methodName: asString(r.methodName),
      methodCode: r.methodCode,
      baseCharge: asString(r.baseCharge, '0.00'),
      calculatedCharge: asString(r.calculatedCharge, '0.00'),
      isFreeShipping: Boolean(r.isFreeShipping),
      estimatedDays: asNullableString(r.estimatedDays),
    });
  }
  return out;
}

export function parsePlacedOrder(raw: unknown): PlacedOrderDto | null {
  const r = asRecord(raw);
  if (!r || typeof r.id !== 'string' || typeof r.orderNumber !== 'string') return null;
  return {
    id: r.id,
    orderNumber: r.orderNumber,
    status: asString(r.status, 'PENDING'),
    paymentStatus: asString(r.paymentStatus, 'PENDING'),
    paymentMethod: normalizeProvider(r.paymentMethod) ?? 'COD',
    subtotal: asString(r.subtotal, '0.00'),
    shippingCharge: asString(r.shippingCharge, '0.00'),
    discount: asString(r.discount, '0.00'),
    tax: asString(r.tax, '0.00'),
    grandTotal: asString(r.grandTotal, '0.00'),
    createdAt: asString(r.createdAt),
  };
}

export function parsePaymentInitiate(raw: unknown): PaymentInitiateResultDto | null {
  const r = asRecord(raw);
  if (
    !r ||
    typeof r.paymentId !== 'string' ||
    typeof r.transactionId !== 'string' ||
    typeof r.gatewayUrl !== 'string'
  ) {
    return null;
  }
  try {
    const url = new URL(r.gatewayUrl);
    if (url.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return {
    paymentId: r.paymentId,
    transactionId: r.transactionId,
    gatewayUrl: r.gatewayUrl,
  };
}

export function parsePaymentStatus(raw: unknown): PaymentStatusDto | null {
  const r = asRecord(raw);
  if (
    !r ||
    typeof r.orderId !== 'string' ||
    typeof r.orderStatus !== 'string' ||
    typeof r.paymentStatus !== 'string'
  ) {
    return null;
  }
  const payments = Array.isArray(r.payments)
    ? r.payments
        .map((entry) => {
          const pr = asRecord(entry);
          if (!pr || typeof pr.id !== 'string') return null;
          return {
            id: pr.id,
            provider: asString(pr.provider),
            status: asString(pr.status),
            amount: asString(pr.amount, '0.00'),
            currency: asString(pr.currency, 'BDT'),
            transactionId: asString(pr.transactionId),
            failureReason: asNullableString(pr.failureReason),
            paidAt: asNullableString(pr.paidAt),
            createdAt: asString(pr.createdAt),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : [];

  return {
    orderId: r.orderId,
    orderStatus: r.orderStatus,
    paymentStatus: r.paymentStatus,
    payments,
  };
}
