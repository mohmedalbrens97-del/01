import { useQuery } from '@tanstack/react-query';
import { listDepartments } from '@/api/departments';

// Department options for the directory filter and the edit-form select. Rarely
// changes, so the default cache behavior is fine.
export function useDepartments() {
  return useQuery({ queryKey: ['departments'], queryFn: listDepartments });
}
