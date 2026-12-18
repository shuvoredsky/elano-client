import { z } from 'zod';

/**
 * Bangladesh mobile number pattern matching `diano-server` validation:
 * Accepts `01[3-9]XXXXXXXX` or `+8801[3-9]XXXXXXXX`.
 */
export const BD_PHONE_REGEX = /^(?:\+8801|01)[3-9]\d{8}$/;

export const bdPhoneSchema = z
  .string()
  .trim()
  .regex(BD_PHONE_REGEX, 'Enter a valid Bangladesh phone number (e.g. 01712345678 or +8801712345678)');

export const optionalBdPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine((val) => val === undefined || BD_PHONE_REGEX.test(val), {
    message: 'Enter a valid Bangladesh phone number (e.g. 01712345678)',
  });
