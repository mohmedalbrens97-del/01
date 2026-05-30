import { env } from './env';

/**
 * Thrown when the request never reached the server (offline, DNS, CORS abort).
 * Pages catch this to show the "Could not reach the server…" message, separate
 * from an HTTP error response (which resolves with a non-ok `Response`).
 */
export class NetworkError extends Error {}

/**
 * Thin wrapper over fetch for our own JSON API. Centralizes the base URL, the
 * session cookie (`credentials: 'include'`), and the JSON content-type, and
 * normalizes a thrown fetch into a typed NetworkError. Callers still inspect
 * `res.status` / `res.json()` themselves — status handling stays per-endpoint.
 */
export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  try {
    return await fetch(`${env.apiUrl}${path}`, {
      credentials: 'include',
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new NetworkError();
  }
}
