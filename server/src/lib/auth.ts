import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { env } from '../config/env.js';
import { prisma } from './prisma.js';
import { userAdditionalFields } from './user-fields.js';
import { sendPasswordResetEmail } from '../services/email.service.js';

// Session-signing secret and canonical auth origin are validated centrally in
// config/env.ts (which fails fast with a clear message if either is missing).
const secret = env.BETTER_AUTH_SECRET;
const baseURL = env.BETTER_AUTH_URL;

// Turn the rate limiter off under tests so runs aren't throttled: Vitest /
// Supertest set NODE_ENV=test; e2e (Playwright) sets DISABLE_RATE_LIMIT.
const rateLimitEnabled =
  env.NODE_ENV !== 'test' && env.DISABLE_RATE_LIMIT !== 'true';

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),

  secret,
  baseURL,

  // The browser client (Vite) is a different origin than the API; allow it
  // through Better Auth's origin/CSRF check. CORS itself is handled in app.ts.
  //
  // Outside production we also trust ngrok tunnel origins (wildcard subdomains):
  // when the app is reached through a single ngrok tunnel, the dev proxy relays
  // /api to the backend but the browser's Origin header is the ngrok host, so it
  // must be trusted for sign-in/reset to pass the origin check. Gated to non-prod
  // so a real deployment never blanket-trusts ngrok.
  trustedOrigins: [
    env.CLIENT_URL,
    ...(env.NODE_ENV !== 'production'
      ? ['https://*.ngrok-free.dev', 'https://*.ngrok-free.app', 'https://*.ngrok.app']
      : []),
  ],

  emailAndPassword: {
    enabled: true,
    disableSignUp: true, // HR Admin creates all accounts — no self-registration

    // Self-service reset links are valid for 1 hour (approved plan). Better
    // Auth's default is already 3600s, but we set it explicitly so the
    // requirement is visible here and survives any future change to the default.
    resetPasswordTokenExpiresIn: 60 * 60,

    // A completed reset is a brand-new credential set by whoever controls the
    // email inbox — drop every existing session so a stale or compromised login
    // can't ride along past the password change.
    revokeSessionsOnPasswordReset: true,

    // Phase 4 swaps the console log for a real Resend send; routing through the
    // email service keeps welcome + reset mail behind one delivery seam. `async`
    // matches Better Auth's Promise-returning signature (Phase 4 will `await`
    // the real send here).
    // eslint-disable-next-line @typescript-eslint/require-await
    sendResetPassword: async ({ user, url }) => {
      sendPasswordResetEmail({ email: user.email, url });
    },

    // Resetting a password is a deliberate password set, so it satisfies the
    // force-change requirement — clear the flag, mirroring the change-password
    // route. `mustChangePassword` is server-only (input:false below), so this
    // is a safe place to lift it.
    onPasswordReset: async ({ user }) => {
      await prisma.user.update({
        where: { id: user.id },
        data: { mustChangePassword: false },
      });
    },
  },

  // No admin plugin: account management flows through our own guarded
  // /api/admin/users route, and RBAC is enforced by requireRole on the DB role.
  // `role` is just a server-controlled user field (input:false) — see
  // user-fields.ts — so it can never be self-assigned to escalate privilege.
  user: {
    additionalFields: userAdditionalFields,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh cookie if older than 1 day
  },

  // Brute-force protection on login: cap sign-in attempts per client IP.
  // Enabled in dev too (Better Auth disables it by default outside production),
  // but off under tests — see `rateLimitEnabled` above. Better Auth counts
  // every request to the path (it can't tell a failed login from a successful
  // one), so this is 20 sign-in attempts per 15-minute window per IP.
  // Counter lives in the database (rate_limits table) so the cap holds across
  // multiple instances and survives restarts — in-memory storage would reset
  // on every deploy and let each extra instance grant another full window.
  rateLimit: {
    enabled: rateLimitEnabled,
    storage: 'database',
    customRules: {
      '/sign-in/email': {
        window: 15 * 60, // 15 minutes, in seconds
        max: 20,
      },
    },
  },
});

export type Auth = typeof auth;
export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session['user'];
