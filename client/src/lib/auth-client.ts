import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields } from 'better-auth/client/plugins';

const apiUrl = import.meta.env.VITE_API_URL;
if (!apiUrl)
  throw new Error('VITE_API_URL is not defined — add it to client/.env');

export const authClient = createAuthClient({
  baseURL: apiUrl,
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
