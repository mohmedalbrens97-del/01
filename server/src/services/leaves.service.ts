import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { countWorkingDays } from '../lib/leave-dates.js';
import { toLeaveRequestDTO, type LeaveRequestDTO } from '../lib/leave-dto.js';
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
  return toLeaveRequestDTO(created);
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
