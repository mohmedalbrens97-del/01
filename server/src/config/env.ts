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

  // Resend API key. Optional in dev/test — the email service only sends through
  // Resend in production; everywhere else it logs to the console (so no key is
  // needed locally). The superRefine below makes it required in production.
  RESEND_API_KEY: z.string().optional(),

  // From address for outbound mail. Defaults to Resend's shared onboarding
  // sender so dev/test work without a verified domain; set a branded address in
  // production once a domain is verified.
  EMAIL_FROM: z.string().min(1).default('HR Portal <onboarding@resend.dev>'),

  // Cron expression for the pending-approval reminder job (node-cron). Defaults
  // to 09:00 every day. The job is only scheduled outside the test env.
  REMINDER_CRON: z.string().min(1).default('0 9 * * *'),

  // Only requests that have been pending at least this many hours are included
  // in a reminder, so a just-submitted request isn't nagged on the next run.
  REMINDER_AFTER_HOURS: z.coerce.number().nonnegative().default(24),

  // Phase 5 — AI Q&A Bot (policy-doc ingestion). On-disk directory for uploaded
  // policy PDFs, resolved relative to the server's working dir. Git-ignored and
  // never served statically (this is a JSON API). Default keeps local dev zero-config.
  POLICY_UPLOAD_DIR: z.string().min(1).default('uploads/policy-docs'),

  // Hard cap on an uploaded policy PDF, in megabytes (multer fileSize limit).
  POLICY_MAX_UPLOAD_MB: z.coerce.number().int().positive().default(20),
});

const parsed = envSchema
  .superRefine((cfg, ctx) => {
    // Fail fast in production if the key is missing — better one clear startup
    // error than silently dropping every email.
    if (cfg.NODE_ENV === 'production' && !cfg.RESEND_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['RESEND_API_KEY'],
        message:
          'RESEND_API_KEY is required when NODE_ENV=production — add it to server/.env',
      });
    }
  })
  .safeParse(process.env);
if (!parsed.success) {
  // Surface every missing/invalid variable at once with their helpful messages.
  const issues = parsed.error.issues.map((i) => i.message).join('\n  - ');
  throw new Error(`Invalid environment configuration:\n  - ${issues}`);
}

export const env = Object.freeze(parsed.data);
