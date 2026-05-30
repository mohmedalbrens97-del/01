import { Navigate, Outlet } from 'react-router-dom';
import { useSession } from '@/lib/auth-client';
import type { Role } from '@/types';

// Role gate for routes nested inside <ProtectedRoute>, which has already
// resolved the session and the mustChangePassword redirect. This is a UX guard
// only — it hides admin screens from non-admins. The real enforcement lives on
// the server (requireRole on each protected endpoint); the client check is
// never trusted for authorization.
export function RequireRole({ role }: { role: Role }) {
  const { data } = useSession();

  if (!data) {
    return <Navigate to="/login" replace />;
  }
  if (data.user.role !== role) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
