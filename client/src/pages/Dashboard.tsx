import { useSession } from '@/lib/auth-client';
import { Role } from '@/types';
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
        <CardContent className="muted-text">
          <p>Role: {data?.user.role ?? Role.Employee}</p>
        </CardContent>
      </Card>
    </div>
  );
}
