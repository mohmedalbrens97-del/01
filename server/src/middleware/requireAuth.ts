import type { Request, Response, NextFunction } from 'express';
import { auth } from '../lib/auth.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await auth.api.getSession({
      headers: req.headers,
    });

    if (!session) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Backstop for an offboarded employee: sign-in is already blocked at the
    // session-create hook and their sessions are revoked on termination, but a
    // still-cached session must not slip through. `active` rides along in the
    // session as a server-only user field (user-fields.ts), so no extra query.
    if (session.user.active === false) {
      res.status(403).json({
        error: 'ACCOUNT_DEACTIVATED',
        message: 'This account has been deactivated.',
      });
      return;
    }

    // Attach only what downstream handlers actually need — never the raw
    // session token or other sensitive Better Auth fields.
    req.user = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role ?? 'employee',
      mustChangePassword: session.user.mustChangePassword ?? false,
    };
    req.session = {
      id: session.session.id,
      expiresAt: session.session.expiresAt,
    };

    // Block every route except the change-password endpoint until password is changed
    if (
      session.user.mustChangePassword &&
      !req.path.endsWith('/change-password')
    ) {
      res.status(403).json({
        error: 'PASSWORD_CHANGE_REQUIRED',
        message: 'You must change your password before continuing.',
      });
      return;
    }

    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}
