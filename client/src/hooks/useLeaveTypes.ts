import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listLeaveTypes,
  createLeaveType,
  updateLeaveType,
  deactivateLeaveType,
} from '@/api/leaveTypes';
import type { CreateLeaveTypeInput, UpdateLeaveTypeInput } from '@/types';

// Leave-type queries/mutations. `includeInactive` is part of the key so the
// admin config view (all types) and the request form (active only) cache
// separately. All mutations invalidate the whole 'leaveTypes' key.
export function useLeaveTypeList(includeInactive = false) {
  return useQuery({
    queryKey: ['leaveTypes', { includeInactive }],
    queryFn: () => listLeaveTypes(includeInactive),
  });
}

export function useCreateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLeaveTypeInput) => createLeaveType(input),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaveTypes'] }),
  });
}

export function useUpdateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateLeaveTypeInput }) =>
      updateLeaveType(id, input),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaveTypes'] }),
  });
}

export function useDeactivateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deactivateLeaveType(id),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['leaveTypes'] }),
  });
}
