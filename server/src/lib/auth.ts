import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin } from 'better-auth/plugins';
import { prisma } from './prisma.js';

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),

  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',

  emailAndPassword: {
    enabled: true,
    disableSignUp: true, // HR Admin creates all accounts — no self-registration
    sendResetPassword: async ({ user, url }) => {
      // Phase 4: replace with Resend email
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
