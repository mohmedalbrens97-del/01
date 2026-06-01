import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createLeave, listMyLeave, cancelLeave } from '@/api/leaves';
import type { CreateLeaveInput, ListMyLeaveParams } from '@/types';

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
