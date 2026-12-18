import { z } from 'zod';
import { BD_PHONE_REGEX } from '@/features/auth/schemas';
import { isSafeUrl } from '@/lib/security/url';
import type {
  CheckoutSessionDto,
  PaymentInitiateResultDto,
  PaymentStatusDto,
  PlacedOrderDto,
  ShippingMethodOptionDto,
} from './types';

function normalizeClientMediaUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/')) {
    if (process.env.NODE_ENV !== 'production') {
      return `http://localhost:5000${trimmed}`;
    }
    return null;
  }
  return isSafeUrl(trimmed) ? trimmed : null;
}

const moneyStringSchema = z.union([z.string(), z.number()]).transform((v) => String(v));

export const checkoutFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.'),
  phone: z
    .string()
    .trim()
    .regex(BD_PHONE_REGEX, 'Enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX).'),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || z.string().email().safeParse(v).success,
      'Please enter a valid email address.'
    ),
  consentForRecovery: z.boolean(),
  address: z
    .string()
    .trim()
    .min(5, 'Street address must be at least 5 characters.')
    .max(255, 'Street address cannot exceed 255 characters.'),
  district: z
    .string()
    .trim()
    .min(2, 'District is required.')
    .max(100, 'District cannot exceed 100 characters.'),
  area: z
    .string()
    .trim()
    .min(2, 'Area / Thana is required.')
    .max(100, 'Area / Thana cannot exceed 100 characters.'),
  deliveryMethodCode: z.string().trim().min(2, 'Please select a shipping method.'),
  paymentProvider: z.enum(['COD', 'SSLCOMMERZ'], {
    message: 'Please select a payment method.',
  }),
  customerNotes: z.string().trim().max(500, 'Notes cannot exceed 500 characters.'),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export const couponFormSchema = z.object({
  code: z.string().trim().min(2, 'Enter a coupon code.').max(50, 'Coupon code is too long.'),
});

export type CouponFormValues = z.infer<typeof couponFormSchema>;

const checkoutItemSchema = z.object({
  variantId: z.string(),
  name: z.string().default('Product Item'),
  sku: z.string().optional().default(''),
  price: moneyStringSchema,
  quantity: z.number().int().min(1),
  lineTotal: moneyStringSchema,
  thumbnailUrl: z.string().nullable().optional().default(null),
});

const checkoutSessionSchema = z.object({
  sessionId: z.string(),
  status: z.enum(['ACTIVE', 'ABANDONED', 'RECOVERED', 'CONVERTED', 'EXPIRED']).default('ACTIVE'),
  isGuest: z.boolean().default(true),
  expiresAt: z.string(),
  lastActivityAt: z.string(),
  lastCompletedStep: z.string().nullable().optional().default(null),
  items: z.array(checkoutItemSchema).default([]),
  customerInfo: z
    .object({
      name: z.string(),
      phone: z.string(),
      email: z.string().optional(),
      consentForRecovery: z.boolean().optional(),
    })
    .nullable()
    .optional()
    .default(null),
  shippingAddress: z
    .object({
      address: z.string(),
      district: z.string(),
      area: z.string(),
      zoneName: z.string().optional(),
    })
    .nullable()
    .optional()
    .default(null),
  deliveryMethod: z
    .object({
      code: z.string(),
      name: z.string(),
      estimatedDays: z.string().optional(),
    })
    .nullable()
    .optional()
    .default(null),
  paymentMethod: z
    .object({
      selected: z.enum(['COD', 'SSLCOMMERZ']).nullable().optional().default(null),
      availableProviders: z
        .array(z.enum(['COD', 'SSLCOMMERZ']))
        .optional()
        .default(['COD', 'SSLCOMMERZ']),
    })
    .optional()
    .default({ selected: null, availableProviders: ['COD', 'SSLCOMMERZ'] }),
  totals: z.object({
    subtotal: moneyStringSchema,
    shippingCharge: moneyStringSchema,
    discount: moneyStringSchema,
    tax: moneyStringSchema,
    grandTotal: moneyStringSchema,
  }),
});

const shippingMethodSchema = z.object({
  zoneId: z.string(),
  zoneName: z.string(),
  methodId: z.string(),
  methodName: z.string(),
  methodCode: z.string(),
  baseCharge: moneyStringSchema,
  calculatedCharge: moneyStringSchema,
  isFreeShipping: z.boolean().default(false),
  estimatedDays: z.string().nullable().optional().default(null),
});

const placedOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  status: z.string().default('PENDING'),
  paymentStatus: z.string().default('PENDING'),
  paymentMethod: z.enum(['COD', 'SSLCOMMERZ']).default('COD'),
  subtotal: moneyStringSchema.optional().default('0.00'),
  shippingCharge: moneyStringSchema.optional().default('0.00'),
  discount: moneyStringSchema.optional().default('0.00'),
  tax: moneyStringSchema.optional().default('0.00'),
  grandTotal: moneyStringSchema.optional().default('0.00'),
  createdAt: z.string().optional().default(''),
});

const paymentInitiateSchema = z.object({
  paymentId: z.string(),
  transactionId: z.string(),
  gatewayUrl: z.string().url(),
});

const paymentStatusSchema = z.object({
  orderId: z.string(),
  orderStatus: z.string(),
  paymentStatus: z.string(),
  payments: z
    .array(
      z.object({
        id: z.string(),
        provider: z.string(),
        status: z.string(),
        amount: moneyStringSchema,
        currency: z.string().default('BDT'),
        transactionId: z.string(),
        failureReason: z.string().nullable().optional().default(null),
        paidAt: z.string().nullable().optional().default(null),
        createdAt: z.string().optional().default(''),
      })
    )
    .default([]),
});

export function parseCheckoutSession(raw: unknown): CheckoutSessionDto | null {
  const parsed = checkoutSessionSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    items: parsed.data.items.map((item) => ({
      ...item,
      thumbnailUrl: normalizeClientMediaUrl(item.thumbnailUrl),
    })),
  };
}

export function parseShippingMethods(raw: unknown): ShippingMethodOptionDto[] {
  if (!Array.isArray(raw)) return [];
  const out: ShippingMethodOptionDto[] = [];
  for (const item of raw) {
    const parsed = shippingMethodSchema.safeParse(item);
    if (parsed.success) out.push(parsed.data);
  }
  return out;
}

export function parsePlacedOrder(raw: unknown): PlacedOrderDto | null {
  const parsed = placedOrderSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function parsePaymentInitiate(raw: unknown): PaymentInitiateResultDto | null {
  const parsed = paymentInitiateSchema.safeParse(raw);
  if (!parsed.success) return null;
  // Require strict https:// gateway URL returned by our server
  try {
    const url = new URL(parsed.data.gatewayUrl);
    if (url.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return parsed.data;
}

export function parsePaymentStatus(raw: unknown): PaymentStatusDto | null {
  const parsed = paymentStatusSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
