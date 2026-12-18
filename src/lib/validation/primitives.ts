import { z } from 'zod';

export { BD_PHONE_REGEX, bdPhoneSchema, optionalBdPhoneSchema } from './phone';

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email address is required')
  .email('Enter a valid email address');

/**
 * Mirrors diano-server password rules: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number.
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export function requiredString(label: string, min = 1, max = 200) {
  return z
    .string()
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);
}

export function optionalString(max = 500) {
  return z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .transform((v) => (v === '' ? undefined : v));
}
