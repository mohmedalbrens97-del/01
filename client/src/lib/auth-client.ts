import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields } from 'better-auth/client/plugins';
import { env } from './env';

export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  plugins: [
    // Surface the server's server-controlled user fields (see
    // server/src/lib/user-fields.ts) on the client session type so
    // `data.user.role` stays typed for the role-gated UI.
    inferAdditionalFields({
      user: {
        role: { type: 'string' },
        mustChangePassword: { type: 'boolean' },
      },
    }),
  ],
});

export const {
  signIn,
  signOut,
  useSession,
  requestPasswordReset,
  resetPassword,
} = authClient;
