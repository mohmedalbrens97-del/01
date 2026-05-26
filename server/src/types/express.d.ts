// Minimal, safe shapes attached to the request by requireAuth.
// We deliberately do NOT expose the full Better Auth user/session objects:
// the raw session carries the session `token` (a bearer credential) plus
// fields like banReason/ipAddress that no handler needs. Keeping these
// narrow limits what can leak if a handler ever serializes them.
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  mustChangePassword: boolean;
}

export interface AuthSession {
  id: string;
  expiresAt: Date;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      session?: AuthSession;
    }
  }
}
