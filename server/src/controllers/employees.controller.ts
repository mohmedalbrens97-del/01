import type { Request, Response } from 'express';
import {
  listEmployeesQuerySchema,
  updateEmployeeSchema,
  terminateEmployeeSchema,
} from '../validation/employees.schema.js';
import {
  listEmployees,
  getEmployee,
  updateEmployee,
  terminateEmployee,
  reactivateEmployee,
  type Viewer,
} from '../services/employees.service.js';
import { z } from 'zod';
import { ValidationError } from '../http/errors.js';

// requireAuth guarantees req.user is set before these handlers run.
function viewerOf(req: Request): Viewer {
  return { userId: req.user!.id, role: req.user!.role };
}

// Express types a route param as string | string[]; our routes only ever bind a
// single :id, so collapse to the first value.
function idParam(req: Request): string {
  const { id } = req.params;
  return Array.isArray(id) ? id[0] : id;
}

// GET /api/employees — directory list (search/filter/paginate). Viewer is passed
// through so the service can gate the terminated (former-employees) view to admins.
export async function listEmployeesHandler(req: Request, res: Response) {
  const parsed = listEmployeesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }

  res.json(await listEmployees(viewerOf(req), parsed.data));
}

// GET /api/employees/:id — single profile (:id may be "me").
export async function getEmployeeHandler(req: Request, res: Response) {
  res.json(await getEmployee(viewerOf(req), idParam(req)));
}

// PATCH /api/employees/:id — edit with split rights (:id may be "me").
export async function updateEmployeeHandler(req: Request, res: Response) {
  const parsed = updateEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }

  res.json(await updateEmployee(viewerOf(req), idParam(req), parsed.data));
}

// POST /api/employees/:id/terminate — offboard (soft-delete). Admin-only at the
// route; the service also blocks self-offboarding.
export async function terminateEmployeeHandler(req: Request, res: Response) {
  const parsed = terminateEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }

  res.json(await terminateEmployee(viewerOf(req), idParam(req), parsed.data));
}

// POST /api/employees/:id/reactivate — rehire a former employee. Admin-only.
export async function reactivateEmployeeHandler(req: Request, res: Response) {
  res.json(await reactivateEmployee(viewerOf(req), idParam(req)));
}
