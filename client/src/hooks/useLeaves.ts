import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  createLeave,
  listMyLeave,
  cancelLeave,
  getLeaveBalance,
  setAllowance,
  listApprovalQueue,
  decideLeave,
  listTeamCalendar,
} from '@/api/leaves';
import type {
  ApprovalQueueParams,
  CreateLeaveInput,
  DecideLeaveInput,
  ListMyLeaveParams,
  SetAllowanceInput,
} from '@/types';

// Leave-request queries/mutations. The list params are part of the key so each
// status/page variant caches separately. Mutations invalidate the whole
// 'leaves' key so the history (and future balance/queue views) refetch.
export function useMyLeave(params: ListMyLeaveParams) {
  return useQuery({
    queryKey: ['leaves', 'mine', params],
    queryFn: () => listMyLeave(params),
    // Hold the current page on screen while the next loads, so `data` is never
    // undefined after the first load (stable rows + page count across paging).
    placeholderData: keepPreviousData,
  });
}

export function useCreateLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLeaveInput) => createLeave(input),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaves'] }),
  });
}

export function useCancelLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelLeave(id),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaves'] }),
  });
}

// Balance for the caller (employeeId omitted) or a permitted employee, for a
// year. Each (employee, year) variant caches separately.
export function useLeaveBalance(employeeId?: string, year?: number) {
  return useQuery({
    queryKey: ['leaves', 'balance', employeeId ?? 'me', year ?? 'current'],
    queryFn: () => getLeaveBalance(employeeId, year),
  });
}

// Admin sets an allocation; invalidates all balance queries so views refresh.
export function useSetAllowance(employeeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SetAllowanceInput) => setAllowance(employeeId, input),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaves', 'balance'] }),
  });
}

// Pending requests the caller may act on (manager/admin). Each page variant
// caches separately.
export function useApprovalQueue(params: ApprovalQueueParams) {
  return useQuery({
    queryKey: ['leaves', 'approvals', params],
    queryFn: () => listApprovalQueue(params),
    // Hold the current page on screen while the next loads, so `data` is never
    // undefined after the first load (stable rows + page count across paging).
    placeholderData: keepPreviousData,
  });
}

// Approve/reject a request; invalidates the whole 'leaves' key so the queue,
// the requester's history, and balance views all refetch. onSettled (not just
// onSuccess) so a 409 — someone else decided first — also refreshes the now-
// stale queue.
export function useDecideLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DecideLeaveInput }) =>
      decideLeave(id, input),
    onSettled: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaves'] }),
  });
}

// Company-wide approved absences in the [from, to] window, for the team
// calendar. Each window caches separately; keepPreviousData holds the current
// month on screen while the next month loads (no skeleton flash on navigation).
// The create/decide mutations invalidate the whole 'leaves' key, so an approval
// refreshes the calendar too.
export function useTeamCalendar(from: string, to: string) {
  return useQuery({
    queryKey: ['leaves', 'calendar', from, to],
    queryFn: () => listTeamCalendar(from, to),
    placeholderData: keepPreviousData,
  });
}
