import { Link, NavLink, Outlet } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, User } from 'lucide-react';
import { authClient, useSession } from '@/lib/auth-client';
import { Role } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ThemeToggle';

// Shared pill shape for a top-level nav label: a rounded, teal-tinted border
// that deepens (more opaque) on hover/open/active so the whole row reads as a
// set of chips with a single accent colour.
const navPill = 'rounded-full border px-3 py-1.5 text-sm transition-colors';

// Teal accent shared by every interactive chip: faint border at rest, a darker
// border + faint fill on hover, and the same "lit" look while a menu is open.
const navAccent =
  'border-teal-500/30 text-muted-foreground hover:border-teal-500/70 hover:bg-teal-500/10 hover:text-foreground';
const navAccentOpen =
  'data-[state=open]:border-teal-500/70 data-[state=open]:bg-teal-500/10 data-[state=open]:text-foreground';
const navAccentActive = 'border-teal-500/70 bg-teal-500/10 text-foreground';

// A standalone top-level link (no branches), styled as a pill.
function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(navPill, isActive ? `${navAccentActive} font-medium` : navAccent);
}

// A menu row that links somewhere. NavLink sets aria-current="page" when active,
// which we use for the highlight; Radix closes the menu on select automatically.
function MenuLink({
  to,
  end,
  children,
}: {
  to: string;
  end?: boolean;
  children: React.ReactNode;
}) {
  return (
    <DropdownMenuItem
      asChild
      className="cursor-pointer focus:bg-teal-500/10 focus:text-foreground aria-[current=page]:bg-teal-500/10 aria-[current=page]:font-medium aria-[current=page]:text-foreground"
    >
      <NavLink to={to} end={end}>
        {children}
      </NavLink>
    </DropdownMenuItem>
  );
}

// "Leave" / "Admin" parent pill that opens its branch links as a dropdown.
function NavBranch({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          navPill,
          'group inline-flex items-center gap-1 outline-none',
          navAccent,
          navAccentOpen,
        )}
      >
        {label}
        <ChevronDown className="h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// First letters of the first and last word of a name, for the avatar circle.
function initials(name?: string | null) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

// Standard app shell for the authenticated, non-interstitial pages: a top bar
// (brand + nav + avatar menu) over a centered content column. Public auth pages
// (login/forgot/reset) and the force-change interstitial render their own
// centered card instead and are NOT wrapped by this layout.
export function AppLayout() {
  const { data } = useSession();
  const role = data?.user.role;
  const name = data?.user.name;
  const isAdmin = role === Role.Admin;
  const canViewDirectory = isAdmin || role === Role.Manager;

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-3 md:gap-6">
            {/* Mobile: a hamburger that opens every destination as one flat
                menu (the desktop pills don't fit a phone width). Hidden at md+
                where the pill nav takes over. */}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Open navigation menu"
                className={cn(
                  navPill,
                  'inline-flex items-center md:hidden',
                  navAccent,
                  navAccentOpen,
                )}
              >
                <Menu className="h-5 w-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-52">
                <MenuLink to="/" end>
                  Dashboard
                </MenuLink>
                {canViewDirectory && (
                  <MenuLink to="/directory">Directory</MenuLink>
                )}
                <MenuLink to="/employees/me">My profile</MenuLink>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="muted-text">
                  Leave
                </DropdownMenuLabel>
                <MenuLink to="/leave/mine">My leave</MenuLink>
                <MenuLink to="/leave/submit">Submit leave</MenuLink>
                {canViewDirectory && (
                  <MenuLink to="/leave/approvals">Approvals</MenuLink>
                )}
                <MenuLink to="/leave/balance">My balance</MenuLink>
                <MenuLink to="/leave/calendar">Team calendar</MenuLink>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="muted-text">
                      Admin
                    </DropdownMenuLabel>
                    <MenuLink to="/admin/create-user">Create user</MenuLink>
                    <MenuLink to="/admin/leave-types">Leave types</MenuLink>
                    <MenuLink to="/admin/policy-docs">Policy documents</MenuLink>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Link
              to="/"
              className="font-display text-lg font-semibold tracking-tight"
            >
              HR Portal
            </Link>

            {/* Desktop pill nav: hidden on phones, where the hamburger above
                stands in. */}
            <nav className="hidden items-center gap-2 md:flex">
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
              <NavBranch label="Leave">
                <MenuLink to="/leave/mine">My leave</MenuLink>
                <MenuLink to="/leave/submit">Submit leave</MenuLink>
                {canViewDirectory && (
                  <MenuLink to="/leave/approvals">Approvals</MenuLink>
                )}
                <MenuLink to="/leave/balance">My balance</MenuLink>
                <MenuLink to="/leave/calendar">Team calendar</MenuLink>
              </NavBranch>
              {isAdmin && (
                <NavBranch label="Admin">
                  <MenuLink to="/admin/create-user">Create user</MenuLink>
                  <MenuLink to="/admin/leave-types">Leave types</MenuLink>
                  <MenuLink to="/admin/policy-docs">Policy documents</MenuLink>
                </NavBranch>
              )}
            </nav>
          </div>

          {/* Right cluster: theme picker + the avatar/account menu. */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            {/* Avatar menu: a rounded initials chip + chevron. Opens a panel
                with the user's name (→ profile) and sign out. */}
            <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Account menu"
              className={cn(
                'group flex items-center gap-1.5 rounded-full border p-1 pr-2 outline-none transition-colors',
                'border-teal-500/30 hover:border-teal-500/70 hover:bg-teal-500/10',
                'data-[state=open]:border-teal-500/70 data-[state=open]:bg-teal-500/10',
              )}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500 text-xs font-medium text-white">
                {initials(name)}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem
                asChild
                className="cursor-pointer focus:bg-teal-500/10"
              >
                <Link to="/employees/me">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="flex flex-col">
                    <span className="font-medium text-foreground">
                      {name ?? 'My account'}
                    </span>
                    <span className="muted-text">View profile</span>
                  </span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="cursor-pointer"
                onSelect={() => authClient.signOut()}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
