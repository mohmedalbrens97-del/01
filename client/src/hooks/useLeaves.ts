import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createLeave,
  listMyLeave,
  cancelLeave,
  getLeaveBalance,
  setAllowance,
} from '@/api/leaves';
import type {
  CreateLeaveInput,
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
