// Shared client data-shape interfaces. Declared here (not inline in the file that
// uses them) so the same object shapes can be imported anywhere they're needed.

// Single source of truth for roles: a const object whose props are accessed
// through the parent (Role.Admin) plus a matching union type, so role values are
// never hardcoded. Mirrors the server's roles (server/src/middleware/requireRole.ts).
export const Role = {
  Employee: 'employee',
  Manager: 'manager',
  Admin: 'admin',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

// Display label per role. Record<Role, string> is exhaustive: adding a role to
// Role forces a label here, and anything that derives from it (the CreateUser
// select options) updates automatically — no per-role JSX to maintain.
export const ROLE_LABELS: Record<Role, string> = {
  [Role.Employee]: 'Employee',
  [Role.Manager]: 'Manager',
  [Role.Admin]: 'Admin',
};

// Operation mode for mutation forms/flows. Same const-object + union pattern as
// Role. Only 'create' is exercised today (admin account creation); future
// edit/update screens reuse this instead of re-declaring the literals.
export const MutationMode = {
  Create: 'create',
  Update: 'update',
} as const;
export type MutationMode = (typeof MutationMode)[keyof typeof MutationMode];

// Request body for the self-service password change (POST /api/account/change-password).
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// Request body for admin account creation (POST /api/admin/users).
export interface CreateUserInput {
  name: string;
  email: string;
  role: Role;
}

// Response from admin account creation: the new user + the temp password to hand off.
export interface CreatedUserResponse {
  user: { id: string; email: string; name: string; role: Role };
  tempPassword: string;
}

// The created-account summary shown on the CreateUser page after success.
export interface CreatedUser {
  email: string;
  name: string;
  role: Role;
  tempPassword: string;
}

// ── Employee Records (Phase 2) ────────────────────────────────────────────

// Contract types — const-object + union + label record, same pattern as Role.
// Members mirror the server's ContractType enum (server/prisma/schema.prisma).
export const ContractType = {
  FullTime: 'full_time',
  PartTime: 'part_time',
  Contract: 'contract',
  Intern: 'intern',
} as const;
export type ContractType = (typeof ContractType)[keyof typeof ContractType];

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  [ContractType.FullTime]: 'Full-time',
  [ContractType.PartTime]: 'Part-time',
  [ContractType.Contract]: 'Contract',
  [ContractType.Intern]: 'Intern',
};

// Employment lifecycle — const-object + union + labels (same pattern as Role).
// Members mirror the server's EmploymentStatus enum (server/prisma/schema.prisma).
// `terminated` = soft-deleted / offboarded ("former employee").
export const EmploymentStatus = {
  Active: 'active',
  Terminated: 'terminated',
} as const;
export type EmploymentStatus =
  (typeof EmploymentStatus)[keyof typeof EmploymentStatus];

export const EMPLOYMENT_STATUS_LABELS: Record<EmploymentStatus, string> = {
  [EmploymentStatus.Active]: 'Active',
  [EmploymentStatus.Terminated]: 'Former employee',
};

// Standard HR termination reason categories. Mirrors the server's
// TerminationType enum (server/prisma/schema.prisma). The note is captured
// separately (TerminateEmployeeInput.reason).
export const TerminationType = {
  Resignation: 'resignation',
  Dismissal: 'dismissal',
  EndOfContract: 'end_of_contract',
  Retirement: 'retirement',
  Redundancy: 'redundancy',
  Other: 'other',
} as const;
export type TerminationType =
  (typeof TerminationType)[keyof typeof TerminationType];

export const TERMINATION_TYPE_LABELS: Record<TerminationType, string> = {
  [TerminationType.Resignation]: 'Resignation',
  [TerminationType.Dismissal]: 'Dismissal',
  [TerminationType.EndOfContract]: 'End of contract',
  [TerminationType.Retirement]: 'Retirement',
  [TerminationType.Redundancy]: 'Redundancy',
  [TerminationType.Other]: 'Other',
};

export interface Department {
  id: string;
  name: string;
}

// Basic directory row (GET /api/employees) — visible to every authenticated user.
export interface DirectoryEntry {
  id: string;
  name: string;
  role: Role;
  jobTitle: string | null;
  status: EmploymentStatus;
  department: Department | null;
  photo: string | null;
}

// Full profile (GET /api/employees/:id). Detail fields are present only when the
// server permits the viewer to see them; `editableFields` lists the fields the
// viewer may edit (drives the edit affordances — server still enforces on PATCH).
// The offboarding fields are present only for admins.
export interface EmployeeProfile extends DirectoryEntry {
  editableFields: string[];
  email?: string;
  phone?: string | null;
  hireDate?: string | null;
  contractType?: ContractType | null;
  manager?: { id: string; name: string } | null;
  terminatedAt?: string | null;
  terminationType?: TerminationType | null;
  terminationReason?: string | null;
  directReportsCount?: number;
}

// Body for POST /api/employees/:id/terminate (offboard). A standard reason
// category is required; the free-text note is optional.
export interface TerminateEmployeeInput {
  terminationType: TerminationType;
  reason?: string;
}

export interface EmployeeListResponse {
  data: DirectoryEntry[];
  page: number;
  pageSize: number;
  total: number;
}

// ── Leave Management (Phase 3) ──────────────────────────────────────────────

// Admin-managed leave category (Annual, Sick, …). Mirrors the server DTO in
// server/src/lib/leave-type-dto.ts. Not a const-object union: the set is
// dynamic (Admin adds more at runtime), so it's a plain record.
export interface LeaveType {
  id: string;
  name: string;
  defaultAllocation: number;
  color: string | null;
  isActive: boolean;
}

// Body for POST /api/leave-types. color omitted/null = no calendar tint.
export interface CreateLeaveTypeInput {
  name: string;
  defaultAllocation: number;
  color?: string | null;
  isActive?: boolean;
}

// Body for PATCH /api/leave-types/:id. All optional.
export type UpdateLeaveTypeInput = Partial<CreateLeaveTypeInput>;

export interface ListEmployeesParams {
  q?: string;
  departmentId?: string;
  // Omitted = active (server default). 'terminated' is the admin-only
  // former-employees view.
  status?: EmploymentStatus;
  page?: number;
  pageSize?: number;
}

// Body for PATCH /api/employees/:id. All optional; null clears a nullable field.
export interface UpdateEmployeeInput {
  name?: string;
  email?: string;
  phone?: string | null;
  image?: string | null;
  jobTitle?: string | null;
  departmentId?: string | null;
  managerId?: string | null;
  hireDate?: string | null;
  contractType?: ContractType | null;
}

// Leave request lifecycle — const-object + union + labels (same pattern as Role).
// Members mirror the server's LeaveStatus enum (server/prisma/schema.prisma).
export const LeaveStatus = {
  Pending: 'pending',
  Approved: 'approved',
  Rejected: 'rejected',
} as const;
export type LeaveStatus = (typeof LeaveStatus)[keyof typeof LeaveStatus];

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.Pending]: 'Pending',
  [LeaveStatus.Approved]: 'Approved',
  [LeaveStatus.Rejected]: 'Rejected',
};

// A leave request row. Mirrors the server DTO in server/src/lib/leave-dto.ts.
// Dates are ISO date strings (YYYY-MM-DD); createdAt is a full ISO timestamp.
export interface LeaveRequest {
  id: string;
  leaveType: { id: string; name: string; color: string | null };
  startDate: string;
  endDate: string;
  workingDays: number;
  reason: string | null;
  status: LeaveStatus;
  createdAt: string;
}

// Body for POST /api/leaves. employeeId is never sent — the server derives it
// from the session.
export interface CreateLeaveInput {
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason?: string;
}

// Query params for GET /api/leaves/mine.
export interface ListMyLeaveParams {
  status?: LeaveStatus;
  page?: number;
  pageSize?: number;
}

// Paged response from GET /api/leaves/mine.
export interface MyLeaveResponse {
  data: LeaveRequest[];
  page: number;
  pageSize: number;
  total: number;
}

// A per-type leave balance for a year. Mirrors the server DTO in
// server/src/lib/leave-balance-dto.ts. `available` = allocated − used.
export interface LeaveBalance {
  leaveType: { id: string; name: string; color: string | null };
  year: number;
  allocated: number;
  used: number;
  available: number;
}

// Response from GET /api/leaves/balance[/:employeeId].
export interface BalanceResponse {
  year: number;
  balances: LeaveBalance[];
}

// Body for PATCH /api/leaves/balance/:employeeId (admin sets an allocation).
export interface SetAllowanceInput {
  leaveTypeId: string;
  year: number;
  allocated: number;
}

// ── Leave Approvals (Phase 3, Step 4) ───────────────────────────────────────

// A decision on a request. Mirrors the server's DECISIONS — the two terminal
// states a pending request can move to.
export type LeaveDecision = Extract<
  LeaveStatus,
  'approved' | 'rejected'
>;

// Body for POST /api/leaves/:id/decision. A note is required when rejecting
// (enforced by the schema), optional when approving.
export interface DecideLeaveInput {
  decision: LeaveDecision;
  note?: string;
}

// An approval-queue row. Mirrors the server DTO (LeaveApprovalDTO): a leave
// request plus the requester's identity and the decision fields.
export interface LeaveApproval extends LeaveRequest {
  employee: { id: string; name: string; role: Role };
  decisionNote: string | null;
  decidedAt: string | null;
}

// Query params for GET /api/leaves/approvals.
export interface ApprovalQueueParams {
  page?: number;
  pageSize?: number;
}

// Paged response from GET /api/leaves/approvals.
export interface ApprovalQueueResponse {
  data: LeaveApproval[];
  page: number;
  pageSize: number;
  total: number;
}

// ── Team Calendar (Phase 3, Step 5) ─────────────────────────────────────────

// A company-wide approved absence shown on the team calendar. Mirrors the server
// DTO (TeamCalendarEventDTO): the requester's name + the leave type only —
// deliberately no reason/role/decision fields, since the calendar is visible to
// all roles. Dates are ISO date strings (YYYY-MM-DD); endDate is inclusive.
export interface TeamCalendarEvent {
  id: string;
  employee: { id: string; name: string };
  leaveType: { id: string; name: string; color: string | null };
  startDate: string;
  endDate: string;
  workingDays: number;
}

// Response from GET /api/leaves/calendar. Echoes the requested window.
export interface TeamCalendarResponse {
  from: string;
  to: string;
  events: TeamCalendarEvent[];
}

// ── AI Q&A Bot (Phase 5) ────────────────────────────────────────────────────

// Ingestion lifecycle of an uploaded policy PDF — const-object + union + labels
// (same pattern as LeaveStatus). Mirrors the server's DocStatus enum
// (server/prisma/schema.prisma).
export const DocStatus = {
  Processing: 'processing',
  Ready: 'ready',
  Failed: 'failed',
} as const;
export type DocStatus = (typeof DocStatus)[keyof typeof DocStatus];

export const DOC_STATUS_LABELS: Record<DocStatus, string> = {
  [DocStatus.Processing]: 'Processing',
  [DocStatus.Ready]: 'Ready',
  [DocStatus.Failed]: 'Failed',
};

// An uploaded HR policy document. Mirrors the server DTO in
// server/src/lib/policy-document-dto.ts. The on-disk `storedName` is server-only
// and deliberately absent. createdAt is a full ISO timestamp.
export interface PolicyDocument {
  id: string;
  filename: string;
  sizeBytes: number;
  status: DocStatus;
  chunkCount: number;
  error: string | null;
  createdAt: string;
}
