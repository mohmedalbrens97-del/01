import type { Request, Response, NextFunction } from 'express';

export type Role = 'admin' | 'manager' | 'employee';

/**
 * Usage: router.get('/admin-only', requireAuth, requireRole('admin'), handler)
 *        router.get('/managers', requireAuth, requireRole('admin', 'manager'), handler)
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.user?.role as Role | undefined;
    if (!userRole || !roles.includes(userRole)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    next();
  };
}
