import type { Request, Response } from 'express';
import {
  createLeaveTypeSchema,
  updateLeaveTypeSchema,
  listLeaveTypesQuerySchema,
} from '../validation/leave-types.schema.js';
import {
  listLeaveTypes,
  createLeaveType,
  updateLeaveType,
  deactivateLeaveType,
} from '../services/leave-types.service.js';
import { z } from 'zod';
import { ValidationError } from '../http/errors.js';

// Express types a route param as string | string[]; our routes only ever bind a
// single :id, so collapse to the first value (same helper as employees).
function idParam(req: Request): string {
  const { id } = req.params;
  return Array.isArray(id) ? id[0] : id;
}

// GET /api/leave-types — any authenticated user (the request form needs the
// active types). `?all=true` additionally returns inactive types, but only for
// admins; everyone else gets active-only regardless of the query.
export async function listLeaveTypesHandler(req: Request, res: Response) {
  const parsed = listLeaveTypesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  const includeInactive =
    parsed.data.all === 'true' && req.user?.role === 'admin';
  res.json(await listLeaveTypes(includeInactive));
}

// POST /api/leave-types — admin only (route-guarded).
export async function createLeaveTypeHandler(req: Request, res: Response) {
  const parsed = createLeaveTypeSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.status(201).json(await createLeaveType(parsed.data));
}

// PATCH /api/leave-types/:id — admin only.
export async function updateLeaveTypeHandler(req: Request, res: Response) {
  const parsed = updateLeaveTypeSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await updateLeaveType(idParam(req), parsed.data));
}

// DELETE /api/leave-types/:id — admin only. Soft delete (deactivate).
export async function deactivateLeaveTypeHandler(req: Request, res: Response) {
  res.json(await deactivateLeaveType(idParam(req)));
}
