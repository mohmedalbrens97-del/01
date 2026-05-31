import { useDashboard } from '@/hooks/useDashboard';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function Dashboard() {
  const vm = useDashboard();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>
            Welcome back{vm.name ? `, ${vm.name}` : ''}
          </CardTitle>
          <CardDescription>You are signed in to the HR Portal.</CardDescription>
        </CardHeader>
        <CardContent className="muted-text">
          <p>Role: {vm.role}</p>
        </CardContent>
      </Card>
    </div>
  );
}
