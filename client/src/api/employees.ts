import { api } from '@/lib/axios';
import type {
  EmployeeListResponse,
  EmployeeProfile,
  ListEmployeesParams,
  TerminateEmployeeInput,
  UpdateEmployeeInput,
} from '@/types';

// Searchable/filterable/paginated directory. The server does the data ops; we
// just pass the query params through.
export async function listEmployees(
  params: ListEmployeesParams,
): Promise<EmployeeListResponse> {
  const res = await api.get<EmployeeListResponse>('/api/employees', { params });
  return res.data;
}

// Single profile. `id` may be an employee id or the literal "me".
export async function getEmployee(id: string): Promise<EmployeeProfile> {
  const res = await api.get<EmployeeProfile>(`/api/employees/${id}`);
  return res.data;
}

// Edit a profile. The server enforces which fields the caller may change; a 403
// means a field outside the caller's rights was sent.
export async function updateEmployee(
  id: string,
  body: UpdateEmployeeInput,
): Promise<EmployeeProfile> {
  const res = await api.patch<EmployeeProfile>(`/api/employees/${id}`, body);
  return res.data;
}

// Offboard (soft-delete) an employee. Admin-only on the server; returns the
// updated profile (now terminated).
export async function terminateEmployee(
  id: string,
  body: TerminateEmployeeInput,
): Promise<EmployeeProfile> {
  const res = await api.post<EmployeeProfile>(
    `/api/employees/${id}/terminate`,
    body,
  );
  return res.data;
}

// Reactivate (rehire) a former employee. Admin-only; returns the updated profile.
export async function reactivateEmployee(id: string): Promise<EmployeeProfile> {
  const res = await api.post<EmployeeProfile>(
    `/api/employees/${id}/reactivate`,
  );
  return res.data;
}
