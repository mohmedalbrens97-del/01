import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  Sparkles,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import { Role, ROLE_LABELS, type Role as RoleType } from '@/types';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// A quick-action destination on the landing page. `manage` tiles are only shown
// to Admins/Managers (same gate AppLayout uses for Directory/Approvals).
interface Tile {
  to: string;
  icon: LucideIcon;
  title: string;
  description: string;
  manage?: boolean;
}

const TILES: Tile[] = [
  {
    to: '/leave/approvals',
    icon: ClipboardCheck,
    title: 'Approvals',
    description: 'Review pending leave requests',
    manage: true,
  },
  {
    to: '/directory',
    icon: Users,
    title: 'Directory',
    description: 'Browse and search employees',
    manage: true,
  },
  {
    to: '/leave/submit',
    icon: CalendarPlus,
    title: 'Submit leave',
    description: 'Request annual or sick time off',
  },
  {
    to: '/leave/balance',
    icon: Wallet,
    title: 'My balance',
    description: 'Days remaining this year',
  },
  {
    to: '/leave/calendar',
    icon: CalendarDays,
    title: 'Team calendar',
    description: "See who's away and when",
  },
  {
    to: '/chat',
    icon: Sparkles,
    title: 'Assistant',
    description: 'Ask about policies and your leave',
  },
  {
    to: '/employees/me',
    icon: User,
    title: 'My profile',
    description: 'View and edit your details',
  },
];

// One quick-action card: a teal-tinted icon tile that lifts on hover, wrapped in
// a Link to its destination.
function QuickAction({ tile }: { tile: Tile }) {
  const Icon = tile.icon;
  return (
    <Link to={tile.to} className="group block">
      <Card className="h-full gap-4 p-5 transition-all group-hover:-translate-y-0.5 group-hover:border-teal-500/40 group-hover:shadow-md">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-500/10 text-teal-700 transition-colors group-hover:bg-teal-500/15">
          <Icon className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <h3 className="font-semibold">{tile.title}</h3>
          <p className="muted-text">{tile.description}</p>
        </div>
      </Card>
    </Link>
  );
}

// Loading placeholder shaped like the real landing: greeting block + a grid of
// quick-action tiles.
function DashboardSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-52" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const vm = useDashboard();

  if (vm.isPending) return <DashboardSkeleton />;

  const role = vm.role as RoleType;
  const canManage = role === Role.Admin || role === Role.Manager;
  const tiles = TILES.filter((t) => !t.manage || canManage);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome back{vm.name ? `, ${vm.name.split(' ')[0]}` : ''}
        </h1>
        <p className="flex items-center gap-2 text-muted-foreground">
          <span
            className={cn(
              'rounded-full border border-teal-500/30 bg-teal-500/10',
              'px-2 py-0.5 text-xs font-medium text-teal-700',
            )}
          >
            {ROLE_LABELS[role]}
          </span>
          <span>Here's everything at a glance.</span>
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-sans text-sm font-medium tracking-wide text-muted-foreground uppercase">
          Quick actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((tile) => (
            <QuickAction key={tile.to} tile={tile} />
          ))}
        </div>
      </section>
    </div>
  );
}
