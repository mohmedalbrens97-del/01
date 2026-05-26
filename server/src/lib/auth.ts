import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin } from 'better-auth/plugins';
import { prisma } from './prisma.js';

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),

  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',

  // The browser client (Vite) is a different origin than the API; allow it
  // through Better Auth's origin/CSRF check. CORS itself is handled in index.ts.
  trustedOrigins: process.env.CLIENT_URL ? [process.env.CLIENT_URL] : [],

  emailAndPassword: {
    enabled: true,
    disableSignUp: true, // HR Admin creates all accounts — no self-registration
    // `async` matches better-auth's Promise-returning signature; Phase 4
    // will `await` the Resend email send here.
    // eslint-disable-next-line @typescript-eslint/require-await
    sendResetPassword: async ({ user, url }) => {
      console.log(`[DEV] Password reset for ${user.email}: ${url}`);
    },
  },

  plugins: [
    admin({
      defaultRole: 'employee',
      adminRoles: ['admin'],
    }),
  ],

  user: {
    additionalFields: {
      mustChangePassword: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false, // Only server can set this, never the user
      },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,  // 7 days
    updateAge: 60 * 60 * 24,       // refresh cookie if older than 1 day
  },
});

export type Auth = typeof auth;
export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session['user'];
