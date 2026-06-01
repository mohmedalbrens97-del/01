import type { Request, Response } from 'express';
import {
  createLeaveRequestSchema,
  listMyLeaveQuerySchema,
} from '../validation/leaves.schema.js';
import {
  createLeaveRequest,
  listMyLeaveRequests,
  cancelLeaveRequest,
} from '../services/leaves.service.js';
import type { Viewer } from '../services/employees.service.js';
import { z } from 'zod';
import { ValidationError } from '../http/errors.js';

// requireAuth guarantees req.user is set before these handlers run.
function viewerOf(req: Request): Viewer {
  return { userId: req.user!.id, role: req.user!.role };
}

function idParam(req: Request): string {
  const { id } = req.params;
  return Array.isArray(id) ? id[0] : id;
}

// POST /api/leaves — file a request for the authenticated employee.
export async function createLeaveHandler(req: Request, res: Response) {
  const parsed = createLeaveRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.status(201).json(await createLeaveRequest(viewerOf(req), parsed.data));
}

// GET /api/leaves/mine — the caller's own request history.
export async function listMyLeaveHandler(req: Request, res: Response) {
  const parsed = listMyLeaveQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await listMyLeaveRequests(viewerOf(req), parsed.data));
}

// DELETE /api/leaves/:id — cancel the caller's own pending request.
export async function cancelLeaveHandler(req: Request, res: Response) {
  await cancelLeaveRequest(viewerOf(req), idParam(req));
  res.status(204).end();
}
