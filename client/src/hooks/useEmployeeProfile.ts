import { useParams } from 'react-router-dom';
import { useEmployee } from '@/hooks/useEmployees';
import { getErrorStatus, isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import type { EmployeeProfile } from '@/types';

type EmployeeProfileViewModel =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'forbidden' }
  | { status: 'error'; message: string }
  | { status: 'ready'; profile: EmployeeProfile; canEdit: boolean; editHref: string };

// Controller for the Employee Profile page: loads the record and resolves the
// 404/403/network branches plus the edit affordance. The page renders the card
// (and its DetailRow rows) from the `ready` view-model.
export function useEmployeeProfile(): EmployeeProfileViewModel {
  const { id = 'me' } = useParams();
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

  return {
    status: 'ready',
    profile,
    canEdit: profile.editableFields.length > 0,
    editHref: `/employees/${id}/edit`,
  };
}
