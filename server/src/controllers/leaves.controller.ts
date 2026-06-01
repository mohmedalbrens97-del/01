import type { Request, Response } from 'express';
import {
  createLeaveRequestSchema,
  listMyLeaveQuerySchema,
} from '../validation/leaves.schema.js';
import {
  createLeaveRequest,
  listMyLeaveRequests,
  cancelLeaveRequest,
  listApprovalQueue,
  decideLeaveRequest,
  listTeamCalendar,
} from '../services/leaves.service.js';
import {
  getBalances,
  setAllowance,
} from '../services/leave-balance.service.js';
import {
  balanceQuerySchema,
  setAllowanceSchema,
  approvalQueueQuerySchema,
  decideLeaveRequestSchema,
  teamCalendarQuerySchema,
} from '../validation/leaves.schema.js';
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

// GET /api/leaves/approvals — pending requests the caller (manager/admin) may
// act on. The service scopes the set by role + manager relationship.
export async function listApprovalQueueHandler(req: Request, res: Response) {
  const parsed = approvalQueueQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await listApprovalQueue(viewerOf(req), parsed.data));
}

// POST /api/leaves/:id/decision — approve/reject a request. Record-level authz
// (approver↔requester) is enforced in the service, beyond the route role gate.
export async function decideLeaveHandler(req: Request, res: Response) {
  const parsed = decideLeaveRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await decideLeaveRequest(viewerOf(req), idParam(req), parsed.data));
}

// GET /api/leaves/calendar — all approved absences overlapping the [from, to]
// window, for the company-wide team calendar (all roles). The narrow DTO
// (name + leave type only) is the privacy boundary; the response echoes the
// requested window as ISO dates.
export async function listTeamCalendarHandler(req: Request, res: Response) {
  const parsed = teamCalendarQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  const events = await listTeamCalendar(parsed.data);
  res.json({
    from: parsed.data.from.toISOString().slice(0, 10),
    to: parsed.data.to.toISOString().slice(0, 10),
    events,
  });
}

// Express binds :employeeId as the param on the balance routes.
function employeeIdParam(req: Request): string {
  const { employeeId } = req.params;
  return Array.isArray(employeeId) ? employeeId[0] : employeeId;
}

// GET /api/leaves/balance — the caller's own balances (default current year).
export async function getMyBalanceHandler(req: Request, res: Response) {
  const parsed = balanceQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await getBalances(viewerOf(req), undefined, parsed.data.year));
}

// GET /api/leaves/balance/:employeeId — a permitted employee's balances
// (service scopes via canViewEmployeeDetail).
export async function getEmployeeBalanceHandler(req: Request, res: Response) {
  const parsed = balanceQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(
    await getBalances(viewerOf(req), employeeIdParam(req), parsed.data.year),
  );
}

// PATCH /api/leaves/balance/:employeeId — admin sets an employee's allocation
// (route-guarded to admin; service re-checks admin + current-year).
export async function setAllowanceHandler(req: Request, res: Response) {
  const parsed = setAllowanceSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await setAllowance(viewerOf(req), employeeIdParam(req), parsed.data));
}
