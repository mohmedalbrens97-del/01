import { isAxiosError } from 'axios';

// Reusable helpers for interpreting errors thrown by the axios instance (lib/axios.ts).
// Mutation onError handlers use these to branch on network failure vs. specific
// HTTP responses without repeating the axios plumbing in every page.

// Shown when the request never reached the server (offline, DNS, CORS abort).
export const NETWORK_ERROR_MESSAGE =
  'Could not reach the server. Check your connection and try again.';

// True when an axios error carries no HTTP response — the request didn't reach
// the server (as opposed to the server responding with an error status).
export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

// HTTP status of an axios error's response, or undefined (network failure / non-axios error).
export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

// The server's machine-readable error code from the JSON body
// (e.g. res.json({ error: 'EMAIL_TAKEN' })), or undefined if absent.
export function getErrorCode(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const data = error.response?.data as { error?: string } | undefined;
  return data?.error;
}
