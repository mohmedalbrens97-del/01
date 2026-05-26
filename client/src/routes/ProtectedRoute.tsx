import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '@/lib/auth-client';

export function ProtectedRoute() {
  const { data, isPending } = useSession();
  const location = useLocation();

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!data) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Force the password change before any other protected page is reachable,
  // but let the change-password page itself through to avoid a redirect loop.
  if (data.user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  return <Outlet />;
}
