export type CheckoutStatus = 'ACTIVE' | 'ABANDONED' | 'RECOVERED' | 'CONVERTED' | 'EXPIRED';
export type PaymentProvider = 'COD' | 'SSLCOMMERZ';

export interface CheckoutSnapshotItemDto {
  variantId: string;
  name: string;
  sku: string;
  price: string;
  quantity: number;
  lineTotal: string;
  thumbnailUrl: string | null;
}

export interface CheckoutTotalsDto {
  subtotal: string;
  shippingCharge: string;
  discount: string;
  tax: string;
  grandTotal: string;
}

export interface CheckoutSessionDto {
  sessionId: string;
  status: CheckoutStatus;
  isGuest: boolean;
  expiresAt: string;
  lastActivityAt: string;
  lastCompletedStep: string | null;
  items: CheckoutSnapshotItemDto[];
  customerInfo: {
    name: string;
    phone: string;
    email?: string;
    consentForRecovery?: boolean;
  } | null;
  shippingAddress: {
    address: string;
    district: string;
    area: string;
    zoneName?: string;
  } | null;
  deliveryMethod: {
    code: string;
    name: string;
    estimatedDays?: string;
  } | null;
  paymentMethod: {
    selected: PaymentProvider | null;
    availableProviders: PaymentProvider[];
  };
  totals: CheckoutTotalsDto;
}

export interface ShippingMethodOptionDto {
  zoneId: string;
  zoneName: string;
  methodId: string;
  methodName: string;
  methodCode: string;
  baseCharge: string;
  calculatedCharge: string;
  isFreeShipping: boolean;
  estimatedDays: string | null;
}

export interface CouponApplyResultDto {
  couponCode: string;
  discountAmount: string;
}

export interface PlacedOrderDto {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: PaymentProvider;
  subtotal: string;
  shippingCharge: string;
  discount: string;
  tax: string;
  grandTotal: string;
  createdAt: string;
}

export interface PaymentInitiateResultDto {
  paymentId: string;
  transactionId: string;
  gatewayUrl: string;
}

export interface PaymentAttemptDto {
  id: string;
  provider: string;
  status: string;
  amount: string;
  currency: string;
  transactionId: string;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface PaymentStatusDto {
  orderId: string;
  orderStatus: string;
  paymentStatus: string;
  payments: PaymentAttemptDto[];
}
