import { z } from 'zod';

/**
 * Single validated source of truth for environment configuration.
 *
 * Previously each value was read and null-checked ad-hoc across index.ts,
 * lib/auth.ts, lib/prisma.ts and services/email.ts. Centralizing it here means a
 * misconfigured server fails fast at startup with one clear message instead of
 * surfacing as a confusing runtime error later.
 *
 * `dotenv/config` is still loaded by the entrypoint (server.ts) and the scripts
 * before this module is imported — this module only *reads* process.env.
 */
const envSchema = z.object({
  // Session-signing secret. Required — a missing/undefined secret would silently
  // weaken session security.
  BETTER_AUTH_SECRET: z
    .string()
    .min(1, 'BETTER_AUTH_SECRET is not defined — add it to server/.env'),

  // Canonical public origin of the auth server (drives reset links, origin/CSRF
  // checks, cookie/route anchoring). Required — a silent localhost fallback would
  // ship broken reset links and a wrong origin in production.
  BETTER_AUTH_URL: z
    .string()
    .min(1, 'BETTER_AUTH_URL is not defined — add it to server/.env'),

  // Origin of the Vite SPA — used for CORS and Better Auth's trusted origins.
  CLIENT_URL: z
    .string()
    .min(1, 'CLIENT_URL is not defined — add it to server/.env'),

  // HTTP port. Optional; defaults to 3000 to match the previous behavior.
  PORT: z.coerce.number().int().positive().default(3000),

  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  // Set to 'true' by the Playwright e2e harness to turn off the rate limiter.
  DISABLE_RATE_LIMIT: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Surface every missing/invalid variable at once with their helpful messages.
  const issues = parsed.error.issues.map((i) => i.message).join('\n  - ');
  throw new Error(`Invalid environment configuration:\n  - ${issues}`);
}

export const env = Object.freeze(parsed.data);
