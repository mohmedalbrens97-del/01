import { useSession } from '@/lib/auth-client';
import { Role } from '@/types';

interface DashboardViewModel {
  name: string | undefined;
  role: string;
  isPending: boolean;
}

// Controller for the Dashboard page: reads the current session. Minimal, but
// kept as a hook so every page follows the same logic/markup split.
export function useDashboard(): DashboardViewModel {
  const { data, isPending } = useSession();
  return {
    name: data?.user.name,
    role: data?.user.role ?? Role.Employee,
    isPending,
  };
}
