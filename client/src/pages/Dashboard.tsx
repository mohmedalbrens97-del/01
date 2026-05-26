import { useSession } from '@/lib/auth-client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function Dashboard() {
  const { data } = useSession();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>
            Welcome back{data?.user.name ? `, ${data.user.name}` : ''}
          </CardTitle>
          <CardDescription>You are signed in to the HR Portal.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <p>Role: {data?.user.role ?? 'employee'}</p>
        </CardContent>
      </Card>
    </div>
  );
}
