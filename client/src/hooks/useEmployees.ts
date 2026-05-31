import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getEmployee, listEmployees, updateEmployee } from '@/api/employees';
import type { ListEmployeesParams, UpdateEmployeeInput } from '@/types';

// Directory list. The params are part of the key, so each search/filter/page is
// cached separately and refetched when they change.
export function useEmployeeList(params: ListEmployeesParams) {
  return useQuery({
    queryKey: ['employees', 'list', params],
    queryFn: () => listEmployees(params),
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
