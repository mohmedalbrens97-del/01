import { Navigate, Outlet } from 'react-router-dom';
import { useSession } from '@/lib/auth-client';
import type { Role } from '@/types';

// Role gate for routes nested inside <ProtectedRoute>, which has already
// resolved the session and the mustChangePassword redirect. Admits any of the
// allowed roles. This is a UX guard only — it hides screens from disallowed
// roles. The real enforcement lives on the server (requireRole on each
// protected endpoint); the client check is never trusted for authorization.
export function RequireRole({ roles }: { roles: Role[] }) {
  const { data } = useSession();

  if (!data) {
    return <Navigate to="/login" replace />;
  }
  if (!roles.includes(data.user.role as Role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
