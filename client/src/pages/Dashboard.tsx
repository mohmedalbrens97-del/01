import { authClient, useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const { data } = useSession();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">HR Portal</h1>
      <p className="text-sm text-muted-foreground">
        Signed in as {data?.user.email}
      </p>
      <Button variant="outline" onClick={() => authClient.signOut()}>
        Sign out
      </Button>
    </main>
  );
}
