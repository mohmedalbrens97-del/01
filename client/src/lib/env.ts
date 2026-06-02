// Single source of truth for client environment configuration. Vite statically
// replaces import.meta.env.* at build time.
//
// VITE_API_URL is the base the browser uses for API + auth calls. Leave it EMPTY
// for same-origin mode: requests then use relative /api paths against the current
// origin, which Vite's dev proxy (see vite.config.ts) forwards to the backend.
// Same-origin is the default because it's what lets a single tunnel (e.g. ngrok)
// expose the client and the API through one host — and it sidesteps cross-origin
// cookie/CORS friction. Set an absolute URL only when the API is served from a
// genuinely different origin.
const apiUrl = import.meta.env.VITE_API_URL ?? '';

export const env = { apiUrl } as const;
