import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  getEmployee,
  listEmployees,
  updateEmployee,
  terminateEmployee,
  reactivateEmployee,
} from '@/api/employees';
import type {
  ListEmployeesParams,
  TerminateEmployeeInput,
  UpdateEmployeeInput,
} from '@/types';

// Directory list. The params are part of the key, so each search/filter/page is
// cached separately and refetched when they change. `keepPreviousData` holds the
// last page's rows on screen while the next page loads, so `data` is never
// undefined after the first load — the page count stays put and the table keeps
// a stable `data` reference instead of churning through an empty array.
export function useEmployeeList(params: ListEmployeesParams) {
  return useQuery({
    queryKey: ['employees', 'list', params],
    queryFn: () => listEmployees(params),
    placeholderData: keepPreviousData,
  });
}

export function useEmployee(id: string) {
  return useQuery({
    queryKey: ['employees', 'detail', id],
    queryFn: () => getEmployee(id),
  });
}

// Edit mutation. On success, refresh the directory and seed the detail cache so
// the profile page shows the new values immediately.
export function useUpdateEmployee(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateEmployeeInput) => updateEmployee(id, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.setQueryData(['employees', 'detail', id], data);
    },
  });
}

// Offboard mutation. On success, refresh the directory (the row leaves the
// active list) and seed the detail cache with the now-terminated profile.
export function useTerminateEmployee(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TerminateEmployeeInput) => terminateEmployee(id, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.setQueryData(['employees', 'detail', id], data);
    },
  });
}

// Reactivate (rehire) mutation. Same cache handling as offboarding.
export function useReactivateEmployee(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => reactivateEmployee(id),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.setQueryData(['employees', 'detail', id], data);
    },
  });
}
