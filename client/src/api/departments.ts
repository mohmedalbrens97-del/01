import { api } from '@/lib/axios';
import type { Department } from '@/types';

// Read-only department list for the directory filter and the edit-form select.
export async function listDepartments(): Promise<Department[]> {
  const res = await api.get<Department[]>('/api/departments');
  return res.data;
}
