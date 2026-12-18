import { z } from 'zod';

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .trim()
    .url('NEXT_PUBLIC_SITE_URL must be a valid URL')
    .default('http://localhost:3000'),
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default('DIANO'),
});

export type PublicConfig = z.infer<typeof publicEnvSchema>;

let cachedPublicConfig: PublicConfig | null = null;

export function getPublicConfig(): PublicConfig {
  if (cachedPublicConfig) return cachedPublicConfig;

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || 'DIANO',
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid public environment configuration: ${parsed.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    );
  }

  cachedPublicConfig = parsed.data;
  return cachedPublicConfig;
}

export const SITE_DEFAULTS = {
  currency: 'BDT',
  currencySymbol: '৳',
  timezone: 'Asia/Dhaka',
  enablePhoneAuth: false,
} as const;
