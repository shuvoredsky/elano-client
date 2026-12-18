import { z } from 'zod';
import { BD_PHONE_REGEX } from '@/features/auth/schemas';

export const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.'),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || BD_PHONE_REGEX.test(v),
      'Enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX).'
    ),
  gender: z.enum(['', 'MALE', 'FEMALE', 'OTHER']),
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v),
      'Please select a valid date.'
    ),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const addressFormSchema = z.object({
  type: z.enum(['SHIPPING', 'BILLING']),
  isDefault: z.boolean(),
  fullName: z
    .string()
    .trim()
    .min(2, 'Recipient name must be at least 2 characters.')
    .max(100, 'Recipient name cannot exceed 100 characters.'),
  phone: z
    .string()
    .trim()
    .regex(BD_PHONE_REGEX, 'Enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX).'),
  alternativePhone: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || BD_PHONE_REGEX.test(v),
      'Enter a valid Bangladeshi phone number.'
    ),
  addressLine: z
    .string()
    .trim()
    .min(5, 'Address line must be at least 5 characters.')
    .max(255, 'Address line cannot exceed 255 characters.'),
  district: z
    .string()
    .trim()
    .min(2, 'District is required.')
    .max(50, 'District cannot exceed 50 characters.'),
  city: z
    .string()
    .trim()
    .min(2, 'City is required.')
    .max(50, 'City cannot exceed 50 characters.'),
  area: z.string().trim().max(50, 'Area cannot exceed 50 characters.'),
  postalCode: z.string().trim().max(20, 'Postal code cannot exceed 20 characters.'),
  landmark: z.string().trim().max(100, 'Landmark cannot exceed 100 characters.'),
});

export type AddressFormValues = z.infer<typeof addressFormSchema>;
