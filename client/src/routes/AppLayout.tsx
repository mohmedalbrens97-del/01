import { Link, NavLink, Outlet } from 'react-router-dom';
import { authClient, useSession } from '@/lib/auth-client';
import { Role } from '@/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// Standard app shell for the authenticated, non-interstitial pages: a top bar
// (brand + nav + signed-in user + sign-out) over a centered content column.
// Public auth pages (login/forgot/reset) and the force-change interstitial
// render their own centered card instead and are NOT wrapped by this layout.
export function AppLayout() {
  const { data } = useSession();
  const role = data?.user.role;
  const isAdmin = role === Role.Admin;
  const canViewDirectory = isAdmin || role === Role.Manager;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'text-sm transition-colors',
      isActive
        ? 'font-medium text-foreground'
        : 'text-muted-foreground hover:text-foreground',
    );

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-semibold">
              HR Portal
            </Link>
            <nav className="flex items-center gap-4">
              <NavLink to="/" end className={navLinkClass}>
                Dashboard
              </NavLink>
              {canViewDirectory && (
                <NavLink to="/directory" className={navLinkClass}>
                  Directory
                </NavLink>
              )}
              <NavLink to="/employees/me" className={navLinkClass}>
                My profile
              </NavLink>
              <NavLink to="/leave/mine" className={navLinkClass}>
                My leave
              </NavLink>
              <NavLink to="/leave/submit" className={navLinkClass}>
                Submit leave
              </NavLink>
              {canViewDirectory && (
                <NavLink to="/leave/approvals" className={navLinkClass}>
                  Approvals
                </NavLink>
              )}
              <NavLink to="/leave/balance" className={navLinkClass}>
                My balance
              </NavLink>
              <NavLink to="/leave/calendar" className={navLinkClass}>
                Team calendar
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin/create-user" className={navLinkClass}>
                  Create user
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin/leave-types" className={navLinkClass}>
                  Leave types
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {data?.user.email && (
              <span className="hidden muted-text sm:inline">
                {data.user.email}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => authClient.signOut()}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
