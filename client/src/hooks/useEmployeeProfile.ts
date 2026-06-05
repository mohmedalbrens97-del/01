import { useParams } from 'react-router-dom';
import { useEmployee } from '@/hooks/useEmployees';
import { useSession } from '@/lib/auth-client';
import { getErrorStatus, isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { EmploymentStatus, Role, type EmployeeProfile } from '@/types';

type EmployeeProfileViewModel =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'forbidden' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      profile: EmployeeProfile;
      id: string;
      canEdit: boolean;
      editHref: string;
      // Admin offboarding affordances. `canOffboard` excludes self (the route
      // 'me' alias) — the server also blocks self-offboarding.
      isAdmin: boolean;
      canOffboard: boolean;
      canReactivate: boolean;
    };

// Controller for the Employee Profile page: loads the record and resolves the
// 404/403/network branches, the edit affordance, and the admin-only offboard /
// reactivate affordances. The page renders the card from the `ready` view-model.
export function useEmployeeProfile(): EmployeeProfileViewModel {
  const { id = 'me' } = useParams();
  const { data: session } = useSession();
  const { data: profile, isPending, isError, error } = useEmployee(id);

  if (isPending) return { status: 'loading' };

  if (isError) {
    if (getErrorStatus(error) === 404) return { status: 'notFound' };
    if (getErrorStatus(error) === 403) return { status: 'forbidden' };
    return {
      status: 'error',
      message: isNetworkError(error)
        ? NETWORK_ERROR_MESSAGE
        : 'Could not load this profile. Please try again.',
    };
  }

  const isAdmin = session?.user.role === Role.Admin;
  const isTerminated = profile.status === EmploymentStatus.Terminated;
  // Don't offer to offboard yourself: 'me' is always self, and the server
  // rejects it regardless.
  const isSelf = id === 'me';

  return {
    status: 'ready',
    profile,
    id,
    canEdit: profile.editableFields.length > 0,
    editHref: `/employees/${id}/edit`,
    isAdmin,
    canOffboard: isAdmin && !isTerminated && !isSelf,
    canReactivate: isAdmin && isTerminated,
  };
}
