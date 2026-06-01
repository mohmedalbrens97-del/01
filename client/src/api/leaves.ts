import { api } from '@/lib/axios';
import type {
  ApprovalQueueParams,
  ApprovalQueueResponse,
  BalanceResponse,
  CreateLeaveInput,
  DecideLeaveInput,
  LeaveApproval,
  LeaveRequest,
  ListMyLeaveParams,
  MyLeaveResponse,
  SetAllowanceInput,
  TeamCalendarResponse,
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

// Balances (Step 3). Omit employeeId for the caller's own; year defaults to the
// current year server-side when omitted.
export async function getLeaveBalance(
  employeeId?: string,
  year?: number,
): Promise<BalanceResponse> {
  const path = employeeId
    ? `/api/leaves/balance/${employeeId}`
    : '/api/leaves/balance';
  const res = await api.get<BalanceResponse>(path, {
    params: year ? { year } : undefined,
  });
  return res.data;
}

// Admin-only: set an employee's allocation for a type/year. Returns the
// refreshed balance list.
export async function setAllowance(
  employeeId: string,
  input: SetAllowanceInput,
): Promise<BalanceResponse> {
  const res = await api.patch<BalanceResponse>(
    `/api/leaves/balance/${employeeId}`,
    input,
  );
  return res.data;
}

// Approvals (Step 4). Manager/admin only — the server scopes the queue by role
// and manager relationship; no employeeId is sent from the client.
export async function listApprovalQueue(
  params: ApprovalQueueParams,
): Promise<ApprovalQueueResponse> {
  const res = await api.get<ApprovalQueueResponse>('/api/leaves/approvals', {
    params,
  });
  return res.data;
}

// Approve or reject a request. A note is required when rejecting.
export async function decideLeave(
  id: string,
  input: DecideLeaveInput,
): Promise<LeaveApproval> {
  const res = await api.post<LeaveApproval>(
    `/api/leaves/${id}/decision`,
    input,
  );
  return res.data;
}

// Team calendar (Step 5). All approved absences company-wide overlapping the
// [from, to] window (ISO YYYY-MM-DD). Visible to every role.
export async function listTeamCalendar(
  from: string,
  to: string,
): Promise<TeamCalendarResponse> {
  const res = await api.get<TeamCalendarResponse>('/api/leaves/calendar', {
    params: { from, to },
  });
  return res.data;
}
