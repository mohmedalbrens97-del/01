import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSession } from '@/lib/auth-client';
import { useLeaveBalance, useSetAllowance } from '@/hooks/useLeaves';
import { Role, type LeaveBalance } from '@/types';
import {
  getErrorStatus,
  isNetworkError,
  NETWORK_ERROR_MESSAGE,
} from '@/lib/api-error';

const CURRENT_YEAR = new Date().getFullYear();
// Years offered in the selector: a little history + next year.
const YEARS = [
  CURRENT_YEAR - 2,
  CURRENT_YEAR - 1,
  CURRENT_YEAR,
  CURRENT_YEAR + 1,
];

export type LeaveBalancePageViewModel =
  | { status: 'loading' }
  | { status: 'forbidden' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      isOwn: boolean;
      year: number;
      years: number[];
      setYear: (year: number) => void;
      balances: LeaveBalance[];
      // Admin may edit allocations only for the current year, and only when
      // viewing a specific employee (not the own-balance page).
      canEdit: boolean;
      save: (leaveTypeId: string, allocated: number) => void;
      savingTypeId: string | null;
      saveError: string | null;
    };

// Controller for the Leave Balance page. Own balance when there's no :employeeId
// in the route; otherwise a named employee's (server scopes the access). Admins
// get inline allocation editing for the current year.
export function useLeaveBalancePage(): LeaveBalancePageViewModel {
  const { employeeId } = useParams();
  const { data: session } = useSession();
  const isAdmin = session?.user.role === Role.Admin;

  const [year, setYear] = useState(CURRENT_YEAR);
  const [saveError, setSaveError] = useState<string | null>(null);

  const balanceQuery = useLeaveBalance(employeeId, year);
  const setAllowanceMutation = useSetAllowance(employeeId ?? 'me');

  const save = (leaveTypeId: string, allocated: number) => {
    setSaveError(null);
    setAllowanceMutation.mutate(
      { leaveTypeId, year, allocated },
      {
        onError: (err) => {
          setSaveError(
            isNetworkError(err)
              ? NETWORK_ERROR_MESSAGE
              : 'Could not save the allocation. Please try again.',
          );
        },
      },
    );
  };

  if (balanceQuery.isPending) return { status: 'loading' };
  if (balanceQuery.isError) {
    const status = getErrorStatus(balanceQuery.error);
    if (status === 403 || status === 404) return { status: 'forbidden' };
    return {
      status: 'error',
      message: isNetworkError(balanceQuery.error)
        ? NETWORK_ERROR_MESSAGE
        : 'Could not load the balance. Please try again.',
    };
  }

  return {
    status: 'ready',
    isOwn: !employeeId,
    year,
    years: YEARS,
    setYear,
    balances: balanceQuery.data.balances,
    canEdit: Boolean(isAdmin && employeeId) && year === CURRENT_YEAR,
    save,
    savingTypeId: setAllowanceMutation.isPending
      ? (setAllowanceMutation.variables?.leaveTypeId ?? null)
      : null,
    saveError,
  };
}
