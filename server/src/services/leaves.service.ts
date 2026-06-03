import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { countWorkingDays } from '../lib/leave-dates.js';
import {
  toLeaveRequestDTO,
  toLeaveApprovalDTO,
  toTeamCalendarEventDTO,
  type LeaveRequestDTO,
  type LeaveApprovalDTO,
  type TeamCalendarEventDTO,
} from '../lib/leave-dto.js';
import { canDecideLeaveRequest } from '../lib/leave-access.js';
import { resolveSubmitRecipients } from '../lib/leave-notify.js';
import {
  sendLeaveSubmittedEmail,
  sendLeaveDecisionEmail,
} from './email.service.js';
import {
  ConflictError,
  ForbiddenError,
  LeaveOverlapError,
  NotFoundError,
  ValidationError,
} from '../http/errors.js';
import type { Viewer } from './employees.service.js';
import type {
  CreateLeaveRequestInput,
  ListMyLeaveQuery,
  ApprovalQueueQuery,
  DecideLeaveRequestInput,
  TeamCalendarQuery,
} from '../validation/leaves.schema.js';

// Selection shared by every read — the leaveType fields the DTO needs, nothing
// more. The DTO allowlist drops the decision columns until Step 4.
const leaveSelect = {
  id: true,
  employeeId: true,
  startDate: true,
  endDate: true,
  workingDays: true,
  reason: true,
  status: true,
  createdAt: true,
  leaveType: { select: { id: true, name: true, color: true } },
} satisfies Prisma.LeaveRequestSelect;

// Approval-queue / decision reads add the requester's identity and the decision
// columns to the base selection — still an allowlist (no auth/internal fields).
const approvalSelect = {
  id: true,
  employeeId: true,
  startDate: true,
  endDate: true,
  workingDays: true,
  reason: true,
  status: true,
  createdAt: true,
  decisionNote: true,
  decidedAt: true,
  leaveType: { select: { id: true, name: true, color: true } },
  employee: {
    select: { id: true, user: { select: { name: true, role: true } } },
  },
} satisfies Prisma.LeaveRequestSelect;

// Team calendar (Step 5). Public to all roles, so the narrowest selection: the
// requester's name + the leave type — no reason/role/decision columns leak.
const calendarSelect = {
  id: true,
  startDate: true,
  endDate: true,
  workingDays: true,
  leaveType: { select: { id: true, name: true, color: true } },
  employee: { select: { id: true, user: { select: { name: true } } } },
} satisfies Prisma.LeaveRequestSelect;

// Statuses that "occupy" a date range for overlap purposes. A rejected request
// frees the dates back up.
const ACTIVE_STATUSES = ['pending', 'approved'] as const;

/** Resolve the caller's own employee id from the session. Leave is always filed
 *  on behalf of the authenticated employee — never an id from the request — so
 *  this is the primary IDOR defense. An authenticated user with no HR profile
 *  cannot file leave. */
async function resolveOwnEmployeeId(viewer: Viewer): Promise<string> {
  const employee = await prisma.employee.findUnique({
    where: { userId: viewer.userId },
    select: { id: true },
  });
  if (!employee) {
    throw new ForbiddenError('You do not have an employee profile.');
  }
  return employee.id;
}

export interface MyLeavePage {
  data: LeaveRequestDTO[];
  page: number;
  pageSize: number;
  total: number;
}

/** Create a pending request for the caller. No approval/balance side effects —
 *  those arrive in Steps 3/4. */
export async function createLeaveRequest(
  viewer: Viewer,
  input: CreateLeaveRequestInput,
): Promise<LeaveRequestDTO> {
  const employeeId = await resolveOwnEmployeeId(viewer);

  // The type must exist and be active — you can't file against a disabled type.
  const type = await prisma.leaveType.findUnique({
    where: { id: input.leaveTypeId },
    select: { id: true, isActive: true },
  });
  if (!type || !type.isActive) {
    throw new ValidationError({
      leaveTypeId: ['Select an active leave type.'],
    });
  }

  // Reject a range that overlaps an existing pending/approved request for this
  // employee. Two ranges overlap iff existing.start <= new.end AND
  // existing.end >= new.start.
  const clash = await prisma.leaveRequest.findFirst({
    where: {
      employeeId,
      status: { in: [...ACTIVE_STATUSES] },
      startDate: { lte: input.endDate },
      endDate: { gte: input.startDate },
    },
    select: { id: true },
  });
  if (clash) throw new LeaveOverlapError();

  const workingDays = countWorkingDays(input.startDate, input.endDate);

  const created = await prisma.leaveRequest.create({
    data: {
      employeeId,
      leaveTypeId: input.leaveTypeId,
      startDate: input.startDate,
      endDate: input.endDate,
      workingDays,
      reason: input.reason ?? null,
    },
    select: leaveSelect,
  });

  // Notify whoever can decide this request — the requester's manager, or the
  // admins (mirrors canDecideLeaveRequest via resolveSubmitRecipients). Fully
  // fire-and-forget: recipient resolution + delivery must never block or fail
  // the submission, so its own failures are caught and logged here.
  void notifyLeaveSubmitted(employeeId, created).catch((err) => {
    console.error('[email] leave-submitted notification failed:', err);
  });

  return toLeaveRequestDTO(created);
}

/** Resolve the approver recipients for a just-created request and email them.
 *  Separated out so createLeaveRequest can fire-and-forget it. */
async function notifyLeaveSubmitted(
  employeeId: string,
  created: {
    startDate: Date;
    endDate: Date;
    workingDays: number;
    leaveType: { name: string };
  },
): Promise<void> {
  const requester = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { managerId: true, user: { select: { name: true, role: true } } },
  });
  if (!requester) return;

  const to = await resolveSubmitRecipients({
    requesterRole: requester.user.role,
    managerId: requester.managerId,
  });
  if (to.length === 0) return;

  await sendLeaveSubmittedEmail({
    to,
    requesterName: requester.user.name,
    leaveTypeName: created.leaveType.name,
    startDate: created.startDate,
    endDate: created.endDate,
    workingDays: created.workingDays,
  });
}

/** The caller's own requests, newest first, optionally filtered by status. */
export async function listMyLeaveRequests(
  viewer: Viewer,
  query: ListMyLeaveQuery,
): Promise<MyLeavePage> {
  const employeeId = await resolveOwnEmployeeId(viewer);
  const { status, page, pageSize } = query;

  const where: Prisma.LeaveRequestWhereInput = { employeeId };
  if (status) where.status = status;

  const [rows, total] = await prisma.$transaction([
    prisma.leaveRequest.findMany({
      where,
      select: leaveSelect,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.leaveRequest.count({ where }),
  ]);

  return { data: rows.map(toLeaveRequestDTO), page, pageSize, total };
}

/** Cancel (delete) the caller's own pending request. 404 if it isn't theirs (so
 *  ids aren't enumerable); 409 if it has already been decided. */
export async function cancelLeaveRequest(
  viewer: Viewer,
  id: string,
): Promise<void> {
  const employeeId = await resolveOwnEmployeeId(viewer);

  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    select: { id: true, employeeId: true, status: true },
  });
  // Not found, or not the caller's — same 404 either way (don't reveal others').
  if (!request || request.employeeId !== employeeId) {
    throw new NotFoundError('Leave request not found.');
  }
  if (request.status !== 'pending') {
    throw new ConflictError('Only pending requests can be cancelled.');
  }

  await prisma.leaveRequest.delete({ where: { id } });
}

export interface ApprovalQueuePage {
  data: LeaveApprovalDTO[];
  page: number;
  pageSize: number;
  total: number;
}

/** Pending requests the caller may act on, oldest-first (longest-waiting at the
 *  top). An admin sees every pending request; a manager sees only their direct
 *  reports who are employees — a manager's own request and other managers'
 *  requests are admin-only, so they never appear here. */
export async function listApprovalQueue(
  viewer: Viewer,
  query: ApprovalQueueQuery,
): Promise<ApprovalQueuePage> {
  const { page, pageSize } = query;

  const where: Prisma.LeaveRequestWhereInput = { status: 'pending' };
  if (viewer.role !== 'admin') {
    const self = await prisma.employee.findUnique({
      where: { userId: viewer.userId },
      select: { id: true },
    });
    if (!self) throw new ForbiddenError('You do not have an employee profile.');
    where.employee = { managerId: self.id, user: { role: 'employee' } };
  }

  const [rows, total] = await prisma.$transaction([
    prisma.leaveRequest.findMany({
      where,
      select: approvalSelect,
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.leaveRequest.count({ where }),
  ]);

  return { data: rows.map(toLeaveApprovalDTO), page, pageSize, total };
}

/** Approve or reject a pending request. Enforces record-level authority
 *  (canDecideLeaveRequest) on top of the route's manager/admin role gate, then
 *  flips the status — and, on approval, deducts the frozen working-days from the
 *  matching year/type balance — inside one transaction. The guarded updateMany
 *  makes a concurrent double-decision a 409 (and prevents a double deduction). */
export async function decideLeaveRequest(
  viewer: Viewer,
  id: string,
  input: DecideLeaveRequestInput,
): Promise<LeaveApprovalDTO> {
  // The viewer's own employee id — for the manager-relationship and self checks.
  // An admin may have no employee profile; that's allowed (stays null).
  const viewerEmployee = await prisma.employee.findUnique({
    where: { userId: viewer.userId },
    select: { id: true },
  });

  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    select: {
      employeeId: true,
      leaveTypeId: true,
      startDate: true,
      endDate: true,
      workingDays: true,
      employee: {
        select: {
          managerId: true,
          userId: true,
          // name + email also feed the decision notification below.
          user: { select: { role: true, name: true, email: true } },
        },
      },
      // name also feeds the decision notification below.
      leaveType: { select: { defaultAllocation: true, name: true } },
    },
  });
  if (!request) throw new NotFoundError('Leave request not found.');

  const isOwner = request.employee.userId === viewer.userId;
  const isManagerOfRequester =
    viewerEmployee != null && request.employee.managerId === viewerEmployee.id;

  if (
    !canDecideLeaveRequest({
      role: viewer.role,
      isOwner,
      requesterRole: request.employee.user.role,
      isManagerOfRequester,
    })
  ) {
    throw new ForbiddenError('You cannot decide this leave request.');
  }

  // Leave is deducted from the balance of the year it starts in.
  const year = request.startDate.getUTCFullYear();

  await prisma.$transaction(async (tx) => {
    const flip = await tx.leaveRequest.updateMany({
      where: { id, status: 'pending' },
      data: {
        status: input.decision,
        approverId: viewer.userId,
        decisionNote: input.note ?? null,
        decidedAt: new Date(),
      },
    });
    if (flip.count === 0) {
      throw new ConflictError('This request has already been decided.');
    }

    if (input.decision === 'approved') {
      // The balance row may not exist yet (never read, never set) — seed it from
      // the type default. Negative `available` is allowed by product decision.
      await tx.leaveBalance.upsert({
        where: {
          employeeId_leaveTypeId_year: {
            employeeId: request.employeeId,
            leaveTypeId: request.leaveTypeId,
            year,
          },
        },
        create: {
          employeeId: request.employeeId,
          leaveTypeId: request.leaveTypeId,
          year,
          allocated: request.leaveType.defaultAllocation,
          used: request.workingDays,
        },
        update: { used: { increment: request.workingDays } },
      });
    }
  });

  const decided = await prisma.leaveRequest.findUniqueOrThrow({
    where: { id },
    select: approvalSelect,
  });

  // Notify the employee of the outcome. Fire-and-forget — the decision is
  // already committed, so a mail failure must not turn a successful approval
  // into an error response.
  void sendLeaveDecisionEmail({
    to: request.employee.user.email,
    employeeName: request.employee.user.name,
    decision: input.decision,
    leaveTypeName: request.leaveType.name,
    startDate: request.startDate,
    endDate: request.endDate,
    note: input.note ?? null,
  }).catch((err) => {
    console.error('[email] leave-decision notification failed:', err);
  });

  return toLeaveApprovalDTO(decided);
}

/** Approved absences overlapping the [from, to] window, for the team calendar.
 *  Visible to every role — by product decision this is a company-wide view, so
 *  there is no per-record authz scoping; the narrow DTO (name + type only) is
 *  the privacy boundary. A request overlaps the window iff startDate <= to AND
 *  endDate >= from. The schema's range cap bounds the result set. */
export async function listTeamCalendar(
  query: TeamCalendarQuery,
): Promise<TeamCalendarEventDTO[]> {
  const rows = await prisma.leaveRequest.findMany({
    where: {
      status: 'approved',
      startDate: { lte: query.to },
      endDate: { gte: query.from },
    },
    select: calendarSelect,
    orderBy: { startDate: 'asc' },
  });
  return rows.map(toTeamCalendarEventDTO);
}
