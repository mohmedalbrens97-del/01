import { api } from '@/lib/axios';
import type {
  LeaveType,
  CreateLeaveTypeInput,
  UpdateLeaveTypeInput,
} from '@/types';

// Leave types (Phase 3). The list is read by any authenticated user (the
// request form needs active types); create/update/delete are admin-only on the
// server. `includeInactive` is only honored for admins server-side.
export async function listLeaveTypes(includeInactive = false): Promise<LeaveType[]> {
  const res = await api.get<LeaveType[]>('/api/leave-types', {
    params: includeInactive ? { all: 'true' } : undefined,
  });
  return res.data;
}

export async function createLeaveType(
  input: CreateLeaveTypeInput,
): Promise<LeaveType> {
  const res = await api.post<LeaveType>('/api/leave-types', input);
  return res.data;
}

export async function updateLeaveType(
  id: string,
  input: UpdateLeaveTypeInput,
): Promise<LeaveType> {
  const res = await api.patch<LeaveType>(`/api/leave-types/${id}`, input);
  return res.data;
}

// Soft delete on the server (marks inactive).
export async function deactivateLeaveType(id: string): Promise<LeaveType> {
  const res = await api.delete<LeaveType>(`/api/leave-types/${id}`);
  return res.data;
}
