import { useDashboard } from '@/hooks/useDashboard';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Loading placeholder shaped like the welcome card: title + description in the
// header, one detail line in the body.
function DashboardCardSkeleton() {
  return (
    <Card className="max-w-md" role="status" aria-label="Loading">
      <CardHeader className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-56" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-4 w-24" />
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const vm = useDashboard();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      {vm.isPending ? (
        <DashboardCardSkeleton />
      ) : (
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Welcome back{vm.name ? `, ${vm.name}` : ''}</CardTitle>
            <CardDescription>
              You are signed in to the HR Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="muted-text">
            <p>Role: {vm.role}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
