import type { Request, Response, NextFunction } from 'express';

/**
 * Minimal shape this gate needs from a session lookup. Keeping it decoupled
 * from Better Auth's concrete session type lets the middleware be unit-tested
 * without a live auth instance or a database.
 */
export type SessionLookup = (
  req: Request,
) => Promise<{ user: { mustChangePassword?: boolean | null } } | null>;

/**
 * `/api/auth/*` endpoints a force-change-pending user must still reach: read
 * their own session (so the client can detect the flag and route them to the
 * change-password screen) and sign out. Matched as exact, full paths — not a
 * suffix — so an unrelated future endpoint can't accidentally fall into the
 * allowlist.
 */
const ALLOWED_WHILE_PENDING = new Set(['/api/auth/get-session', '/api/auth/sign-out']);

/**
 * Force-change-password gate for the Better Auth handler.
 *
 * `requireAuth` enforces `mustChangePassword` on our custom routes, but it never
 * runs on `/api/auth/*` — that subtree is served straight by Better Auth. Without
 * this gate, a user holding a temp-password session could drive Better Auth's own
 * endpoints before completing the forced change. This closes that gap by blocking
 * the whole `/api/auth/*` subtree (except the allowlist) whenever the session's
 * `mustChangePassword` flag is set.
 *
 * Built as a factory taking the session lookup so it can be tested in isolation.
 */
export function makeForcePasswordChangeGate(getSession: SessionLookup) {
  return async function forcePasswordChangeGate(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    // Allowlisted paths go through untouched — skip the session lookup entirely.
    if (ALLOWED_WHILE_PENDING.has(req.path)) {
      next();
      return;
    }

    try {
      const session = await getSession(req);
      if (session?.user.mustChangePassword) {
        res.status(403).json({
          error: 'PASSWORD_CHANGE_REQUIRED',
          message: 'You must change your password before continuing.',
        });
        return;
      }
    } catch {
      // Session lookup failed (e.g. a transient infra error). This gate is
      // defense-in-depth — the custom routes already enforce force-change via
      // requireAuth, and the dangerous admin endpoints are locked off by access
      // control — so fall through rather than turn a lookup blip into a full
      // auth outage. Better Auth still re-evaluates auth on its own.
    }

    next();
  };
}
