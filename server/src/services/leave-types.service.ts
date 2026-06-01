import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { toLeaveTypeDTO, type LeaveTypeDTO } from '../lib/leave-type-dto.js';
import { NotFoundError, ValidationError } from '../http/errors.js';
import type {
  CreateLeaveTypeInput,
  UpdateLeaveTypeInput,
} from '../validation/leave-types.schema.js';

// Duplicate-name (P2002) surfaces as a field error on `name`, matching how the
// client form maps it back onto the input.
const NAME_TAKEN = { name: ['A leave type with that name already exists.'] };

/** List leave types. Active-only by default; `includeInactive` (admin-only,
 *  enforced by the controller) returns the full set for the config panel. */
export async function listLeaveTypes(
  includeInactive = false,
): Promise<LeaveTypeDTO[]> {
  const rows = await prisma.leaveType.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { name: 'asc' },
  });
  return rows.map(toLeaveTypeDTO);
}

export async function createLeaveType(
  input: CreateLeaveTypeInput,
): Promise<LeaveTypeDTO> {
  try {
    const row = await prisma.leaveType.create({
      data: {
        name: input.name,
        defaultAllocation: input.defaultAllocation,
        color: input.color ?? null,
        isActive: input.isActive ?? true,
      },
    });
    return toLeaveTypeDTO(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw new ValidationError(NAME_TAKEN);
    }
    throw err;
  }
}

export async function updateLeaveType(
  id: string,
  patch: UpdateLeaveTypeInput,
): Promise<LeaveTypeDTO> {
  // Only touch keys actually present in the patch (undefined = not provided).
  const data: Prisma.LeaveTypeUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if (patch.defaultAllocation !== undefined) {
    data.defaultAllocation = patch.defaultAllocation;
  }
  if (patch.color !== undefined) data.color = patch.color;
  if (patch.isActive !== undefined) data.isActive = patch.isActive;

  try {
    const row = await prisma.leaveType.update({ where: { id }, data });
    return toLeaveTypeDTO(row);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2025') throw new NotFoundError('Leave type not found.');
      if (err.code === 'P2002') throw new ValidationError(NAME_TAKEN);
    }
    throw err;
  }
}

/** Soft delete: mark inactive instead of removing the row, so requests and
 *  balances created against this type keep resolving. Reactivation goes through
 *  updateLeaveType({ isActive: true }). */
export async function deactivateLeaveType(id: string): Promise<LeaveTypeDTO> {
  try {
    const row = await prisma.leaveType.update({
      where: { id },
      data: { isActive: false },
    });
    return toLeaveTypeDTO(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2025'
    ) {
      throw new NotFoundError('Leave type not found.');
    }
    throw err;
  }
}
