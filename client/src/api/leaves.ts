import { api } from '@/lib/axios';
import type {
  CreateLeaveInput,
  LeaveRequest,
  ListMyLeaveParams,
  MyLeaveResponse,
} from '@/types';

// Self-service leave requests (Phase 3, Step 2). The server scopes every call to
// the authenticated employee — no employeeId is ever sent from the client.
export async function createLeave(
  input: CreateLeaveInput,
): Promise<LeaveRequest> {
  const res = await api.post<LeaveRequest>('/api/leaves', input);
  return res.data;
}

export async function listMyLeave(
  params: ListMyLeaveParams,
): Promise<MyLeaveResponse> {
  const res = await api.get<MyLeaveResponse>('/api/leaves/mine', { params });
  return res.data;
}

export async function cancelLeave(id: string): Promise<void> {
  await api.delete(`/api/leaves/${id}`);
}
