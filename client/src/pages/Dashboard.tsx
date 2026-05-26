import { Link } from 'react-router-dom';
import { authClient, useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const { data } = useSession();
  const isAdmin = data?.user.role === 'admin';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">HR Portal</h1>
      <p className="text-sm text-muted-foreground">
        Signed in as {data?.user.email}
      </p>

      {isAdmin && (
        <Button asChild variant="outline">
          <Link to="/admin/create-user">Create user</Link>
        </Button>
      )}

      <Button variant="outline" onClick={() => authClient.signOut()}>
        Sign out
      </Button>
    </main>
  );
}
