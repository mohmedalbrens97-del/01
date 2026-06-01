import { useState } from 'react';
import { useMyLeave, useCancelLeave } from '@/hooks/useLeaves';
import type { LeaveRequest, LeaveStatus } from '@/types';

const PAGE_SIZE = 20;

// '' = all statuses; otherwise a specific LeaveStatus.
type StatusFilter = '' | LeaveStatus;

// Controller for the My Leave page. Owns the status filter + pagination and the
// list query; exposes a cancel action for pending rows. The page renders the
// table from `rows` (TanStack Table setup stays in the page — its cells are JSX).
export function useMyLeaveHistory() {
  const [status, setStatus] = useState<StatusFilter>('');
  const [page, setPage] = useState(1);

  // Changing the filter snaps back to page 1 (same render, React-sanctioned
  // "store previous value" pattern as useDirectory).
  const [prevStatus, setPrevStatus] = useState<StatusFilter>(status);
  if (status !== prevStatus) {
    setPrevStatus(status);
    setPage(1);
  }

  const { data, isPending, isError, error } = useMyLeave({
    status: status || undefined,
    page,
    pageSize: PAGE_SIZE,
  });
  const cancelMutation = useCancelLeave();

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows: LeaveRequest[] = data?.data ?? [];

  return {
    status,
    setStatus,
    rows,
    isPending,
    isError,
    error,
    page,
    pageCount,
    total,
    goPrev: () => setPage((p) => Math.max(1, p - 1)),
    goNext: () => setPage((p) => p + 1),
    canPrev: page > 1 && !isPending,
    canNext: page < pageCount && !isPending,
    cancel: (id: string) => cancelMutation.mutate(id),
    // The id currently being cancelled (so only its button shows a spinner).
    cancellingId: cancelMutation.isPending
      ? (cancelMutation.variables ?? null)
      : null,
  };
}
