import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  API_BASE_URL: z
    .string()
    .trim()
    .url('API_BASE_URL must be a valid URL (e.g. http://localhost:5000)'),
});

export type ServerConfig = z.infer<typeof serverEnvSchema>;

let cachedServerConfig: ServerConfig | null = null;

export function getServerConfig(): ServerConfig {
  if (cachedServerConfig) return cachedServerConfig;

  const rawBaseUrl =
    process.env.API_BASE_URL ??
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:5000' : undefined);

  const parsed = serverEnvSchema.safeParse({
    API_BASE_URL: rawBaseUrl,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${parsed.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    );
  }

  cachedServerConfig = {
    API_BASE_URL: parsed.data.API_BASE_URL.replace(/\/+$/, ''),
  };
  return cachedServerConfig;
}
