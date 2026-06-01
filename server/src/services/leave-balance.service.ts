import { prisma } from '../lib/prisma.js';
import { canViewEmployeeDetail } from '../lib/employee-access.js';
import {
  toLeaveBalanceDTO,
  type LeaveBalanceDTO,
} from '../lib/leave-balance-dto.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../http/errors.js';
import type { Viewer } from './employees.service.js';
import type { SetAllowanceInput } from '../validation/leaves.schema.js';

const currentYear = () => new Date().getUTCFullYear();

export interface BalancePage {
  year: number;
  balances: LeaveBalanceDTO[];
}

// Resolve the route's employee param to a concrete employee id, enforcing the
// Phase 2 detail-view rule (self / the employee's manager / admin). `me` or an
// absent param means the caller's own record. 404 on an unknown id (don't reveal
// existence), 403 when the caller may not see this person's detail.
async function resolveTargetEmployeeId(
  viewer: Viewer,
  employeeIdParam: string | undefined,
): Promise<string> {
  if (!employeeIdParam || employeeIdParam === 'me') {
    const self = await prisma.employee.findUnique({
      where: { userId: viewer.userId },
      select: { id: true },
    });
    if (!self) throw new ForbiddenError('You do not have an employee profile.');
    return self.id;
  }

  const target = await prisma.employee.findUnique({
    where: { id: employeeIdParam },
    select: { id: true, userId: true, manager: { select: { userId: true } } },
  });
  if (!target) throw new NotFoundError('Employee not found.');

  const isSelf = target.userId === viewer.userId;
  const isManager = target.manager?.userId === viewer.userId;
  if (!canViewEmployeeDetail({ role: viewer.role, isSelf, isManager })) {
    throw new ForbiddenError('You do not have access to this balance.');
  }
  return target.id;
}

// Ensure a balance row exists for each active type for (employee, year), seeded
// from the type's defaultAllocation. `update: {}` makes the upsert a no-op when a
// row already exists, so an admin-set allocation is never clobbered on read.
async function ensureBalances(employeeId: string, year: number): Promise<void> {
  const types = await prisma.leaveType.findMany({
    where: { isActive: true },
    select: { id: true, defaultAllocation: true },
  });

  await prisma.$transaction(
    types.map((type) =>
      prisma.leaveBalance.upsert({
        where: {
          employeeId_leaveTypeId_year: {
            employeeId,
            leaveTypeId: type.id,
            year,
          },
        },
        create: {
          employeeId,
          leaveTypeId: type.id,
          year,
          allocated: type.defaultAllocation,
        },
        update: {},
      }),
    ),
  );
}

// Read balances for the target (default: current year). Lazily seeds rows for
// active types, then returns only active-type balances ordered by type name.
async function readBalances(
  employeeId: string,
  year: number,
): Promise<BalancePage> {
  await ensureBalances(employeeId, year);

  const rows = await prisma.leaveBalance.findMany({
    where: { employeeId, year, leaveType: { isActive: true } },
    select: {
      year: true,
      allocated: true,
      used: true,
      leaveType: { select: { id: true, name: true, color: true } },
    },
    orderBy: { leaveType: { name: 'asc' } },
  });

  return { year, balances: rows.map(toLeaveBalanceDTO) };
}

/** Balances for the caller or a permitted employee, for a year (default current). */
export async function getBalances(
  viewer: Viewer,
  employeeIdParam: string | undefined,
  year?: number,
): Promise<BalancePage> {
  const employeeId = await resolveTargetEmployeeId(viewer, employeeIdParam);
  return readBalances(employeeId, year ?? currentYear());
}

/** Admin-only: set an employee's granted days for one type, current year only.
 *  `used` is never touched here. Returns the refreshed balance list. */
export async function setAllowance(
  viewer: Viewer,
  employeeIdParam: string,
  input: SetAllowanceInput,
): Promise<BalancePage> {
  // Defense in depth — the route already requires admin.
  if (viewer.role !== 'admin') {
    throw new ForbiddenError('Only an admin can adjust allowances.');
  }
  if (input.year !== currentYear()) {
    throw new ValidationError({
      year: ['Only the current year can be adjusted.'],
    });
  }

  const employee = await prisma.employee.findUnique({
    where: { id: employeeIdParam },
    select: { id: true },
  });
  if (!employee) throw new NotFoundError('Employee not found.');

  const type = await prisma.leaveType.findUnique({
    where: { id: input.leaveTypeId },
    select: { id: true },
  });
  if (!type) {
    throw new ValidationError({ leaveTypeId: ['Leave type not found.'] });
  }

  await prisma.leaveBalance.upsert({
    where: {
      employeeId_leaveTypeId_year: {
        employeeId: employee.id,
        leaveTypeId: input.leaveTypeId,
        year: input.year,
      },
    },
    create: {
      employeeId: employee.id,
      leaveTypeId: input.leaveTypeId,
      year: input.year,
      allocated: input.allocated,
    },
    update: { allocated: input.allocated },
  });

  return readBalances(employee.id, input.year);
}
