import type { SessionUser } from '../lib/auth.js';
import type { Session as BetterAuthSession } from 'better-auth';

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
      session?: BetterAuthSession;
    }
  }
}
