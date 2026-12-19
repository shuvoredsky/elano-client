import { z } from 'zod';
import { BD_PHONE_REGEX } from '@/features/auth/schemas';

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

export {
  parseCheckoutSession,
  parsePaymentInitiate,
  parsePaymentStatus,
  parsePlacedOrder,
  parseShippingMethods,
} from './parsers';
