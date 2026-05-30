// Single validated source of truth for client environment configuration.
// Mirrors server/src/config/env.ts: read and check the value once at import so a
// misconfigured client fails fast with one clear message instead of surfacing as
// a confusing runtime error later. Vite statically replaces import.meta.env.*.
const apiUrl = import.meta.env.VITE_API_URL;
if (!apiUrl)
  throw new Error('VITE_API_URL is not defined — add it to client/.env');

export const env = { apiUrl } as const;
