import type { Request, Response, NextFunction } from 'express';
import { auth } from '../lib/auth.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await auth.api.getSession({
      headers: req.headers as Record<string, string>,
    });

    if (!session) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    req.user = session.user;
    req.session = session.session;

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
