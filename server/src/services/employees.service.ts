import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import {
  editableEmployeeFields,
  canViewEmployeeDetail,
  canViewEmployeeProfile,
} from '../lib/employee-access.js';
import {
  toDirectoryEntry,
  toEmployeeProfile,
  type DirectoryEntry,
  type EmployeeProfile,
} from '../lib/employee-dto.js';
import {
  EmailTakenError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../http/errors.js';
import type {
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from '../validation/employees.schema.js';

// The caller's identity, taken from the authenticated session by the controller.
export interface Viewer {
  userId: string;
  role: string;
}

// Selection used for full-profile reads. Includes only what the DTO mappers
// read — notably no password/banned/session data. `manager.userId` is selected
// purely to decide the manager-view relationship; the DTO never outputs it.
const employeeSelect = {
  id: true,
  userId: true,
  phone: true,
  jobTitle: true,
  hireDate: true,
  contractType: true,
  department: { select: { id: true, name: true } },
  manager: {
    select: { id: true, userId: true, user: { select: { name: true } } },
  },
  user: { select: { name: true, email: true, role: true, image: true } },
} satisfies Prisma.EmployeeSelect;

// Leaner selection for the directory list (basic fields only).
const directorySelect = {
  id: true,
  jobTitle: true,
  department: { select: { id: true, name: true } },
  user: { select: { name: true, role: true, image: true } },
} satisfies Prisma.EmployeeSelect;

export interface DirectoryPage {
  data: DirectoryEntry[];
  page: number;
  pageSize: number;
  total: number;
}

/** Searchable, filterable, paginated directory. Basic fields only. Browsing the
 *  directory is gated to Admin/Manager at the route (requireRole), so no
 *  per-viewer gating is needed here. */
export async function listEmployees(
  query: ListEmployeesQuery,
): Promise<DirectoryPage> {
  const { q, departmentId, page, pageSize } = query;

  const where: Prisma.EmployeeWhereInput = {};
  if (departmentId) where.departmentId = departmentId;
  if (q) {
    where.OR = [
      { user: { name: { contains: q, mode: 'insensitive' } } },
      { jobTitle: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [rows, total] = await prisma.$transaction([
    prisma.employee.findMany({
      where,
      select: directorySelect,
      orderBy: { user: { name: 'asc' } },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.employee.count({ where }),
  ]);

  return { data: rows.map(toDirectoryEntry), page, pageSize, total };
}

// Resolve the route id (an employee id, or the literal "me") to a record.
function findEmployee<T extends Prisma.EmployeeSelect>(
  idParam: string,
  viewerUserId: string,
  select: T,
) {
  const where: Prisma.EmployeeWhereUniqueInput =
    idParam === 'me' ? { userId: viewerUserId } : { id: idParam };
  return prisma.employee.findUnique({ where, select });
}

/** Single profile. Basic fields always; detail (email/phone/hireDate/contract/
 *  manager) only for self, the target's manager, or an Admin. */
export async function getEmployee(
  viewer: Viewer,
  idParam: string,
): Promise<EmployeeProfile> {
  const target = await findEmployee(idParam, viewer.userId, employeeSelect);
  if (!target) throw new NotFoundError('Employee not found.');

  const isSelf = target.userId === viewer.userId;
  const isManager = target.manager?.userId === viewer.userId;

  // View gate: Admin/Manager may browse anyone; a plain Employee only themselves.
  if (!canViewEmployeeProfile({ role: viewer.role, isSelf })) {
    throw new ForbiddenError('You do not have access to this profile.');
  }

  const includeDetail = canViewEmployeeDetail({
    role: viewer.role,
    isSelf,
    isManager,
  });
  const editableFields = [
    ...editableEmployeeFields({ role: viewer.role, isSelf }),
  ];

  return toEmployeeProfile(target, includeDetail, editableFields);
}

/** Edit a profile with split rights. Self may set basic fields; Admin may set
 *  all. Any field outside the caller's allowed set is rejected with 403. */
export async function updateEmployee(
  viewer: Viewer,
  idParam: string,
  patch: UpdateEmployeeInput,
): Promise<EmployeeProfile> {
  const target = await findEmployee(idParam, viewer.userId, {
    id: true,
    userId: true,
  });
  if (!target) throw new NotFoundError('Employee not found.');

  // Field-level RBAC. Empty allowed set ⇒ caller can't edit this record at all.
  const isSelf = target.userId === viewer.userId;
  const allowed = editableEmployeeFields({ role: viewer.role, isSelf });
  if (allowed.size === 0) {
    throw new ForbiddenError('You cannot edit this profile.');
  }
  const forbidden = Object.keys(patch).filter(
    (key) => !allowed.has(key as never),
  );
  if (forbidden.length > 0) {
    throw new ForbiddenError(
      `You are not allowed to edit: ${forbidden.join(', ')}.`,
    );
  }

  if (patch.managerId && patch.managerId === target.id) {
    throw new ValidationError({
      managerId: ['An employee cannot be their own manager.'],
    });
  }

  // Pre-validate relations so we return precise field errors rather than an
  // opaque FK failure from the write.
  if (patch.departmentId) {
    const dept = await prisma.department.findUnique({
      where: { id: patch.departmentId },
      select: { id: true },
    });
    if (!dept) {
      throw new ValidationError({ departmentId: ['Department not found.'] });
    }
  }
  if (patch.managerId) {
    const mgr = await prisma.employee.findUnique({
      where: { id: patch.managerId },
      select: { id: true },
    });
    if (!mgr) throw new ValidationError({ managerId: ['Manager not found.'] });
  }

  // Split the patch across the two tables. Only keys actually present are
  // touched (undefined = not provided; null = clear).
  const userData: Prisma.UserUpdateInput = {};
  if (patch.name !== undefined) userData.name = patch.name;
  if (patch.email !== undefined) userData.email = patch.email.toLowerCase();
  if (patch.image !== undefined) userData.image = patch.image;

  const employeeData: Prisma.EmployeeUpdateInput = {};
  if (patch.phone !== undefined) employeeData.phone = patch.phone;
  if (patch.jobTitle !== undefined) employeeData.jobTitle = patch.jobTitle;
  if (patch.hireDate !== undefined) employeeData.hireDate = patch.hireDate;
  if (patch.contractType !== undefined) {
    employeeData.contractType = patch.contractType;
  }
  if (patch.departmentId !== undefined) {
    employeeData.department =
      patch.departmentId === null
        ? { disconnect: true }
        : { connect: { id: patch.departmentId } };
  }
  if (patch.managerId !== undefined) {
    employeeData.manager =
      patch.managerId === null
        ? { disconnect: true }
        : { connect: { id: patch.managerId } };
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: target.userId }, data: userData });
      }
      if (Object.keys(employeeData).length > 0) {
        await tx.employee.update({ where: { id: target.id }, data: employeeData });
      }
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw new EmailTakenError();
    }
    throw err;
  }

  // The editor is always self or Admin, so they may see the full detail and
  // we already computed which fields they may edit.
  const updated = await prisma.employee.findUnique({
    where: { id: target.id },
    select: employeeSelect,
  });
  return toEmployeeProfile(updated!, true, [...allowed]);
}
