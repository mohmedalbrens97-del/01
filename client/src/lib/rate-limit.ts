// Shared rate-limit messaging for the auth forms. Better Auth returns 429 with an
// `X-Retry-After` header (a count of seconds, exposed via CORS in the server's
// app.ts) when a per-IP cap is hit. Login and ForgotPassword both render the wait.

// Render a seconds count as a rounded, human-friendly wait. Rounds up so we never
// tell someone to retry too early.
export function formatWait(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  return `${seconds} second${seconds === 1 ? '' : 's'}`;
}

/**
 * Build the "too many attempts" message from the 429 response headers. `lead` is
 * the situation-specific opener (e.g. "Too many sign-in attempts."). Falls back
 * to a generic wait when X-Retry-After is missing or unreadable.
 */
export function retryAfterMessage(headers: Headers, lead: string): string {
  const retryAfter = Number(headers.get('X-Retry-After'));
  return Number.isFinite(retryAfter) && retryAfter > 0
    ? `${lead} Please wait ${formatWait(retryAfter)} and try again.`
    : `${lead} Please wait a few minutes and try again.`;
}
