import { createAuthClient } from 'better-auth/client';
import { adminClient } from 'better-auth/client/plugins';

const apiUrl = import.meta.env.VITE_API_URL;
if (!apiUrl) throw new Error('VITE_API_URL is not defined — add it to client/.env');

export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [adminClient()],
});

export const { signIn, signOut, signUp, useSession } = authClient;
