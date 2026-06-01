import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  createLeaveHandler,
  listMyLeaveHandler,
  cancelLeaveHandler,
  getMyBalanceHandler,
  getEmployeeBalanceHandler,
  setAllowanceHandler,
  listApprovalQueueHandler,
  decideLeaveHandler,
  listTeamCalendarHandler,
} from '../controllers/leaves.controller.js';

export const leavesRouter = Router();

// Self-service leave (Step 2). All routes are plain requireAuth — any
// authenticated role files/views/cancels their OWN requests, and the service
// derives the employee from the session (never from input). Approval routes
// (requireRole manager/admin) arrive in Step 4.
leavesRouter.post('/', requireAuth, createLeaveHandler);
leavesRouter.get('/mine', requireAuth, listMyLeaveHandler);

// Leave balances (Step 3). Own balance is self-service; a named employee's
// balance is gated in the service (self / their manager / admin). Setting an
// allocation is admin-only at the route AND re-checked in the service.
leavesRouter.get('/balance', requireAuth, getMyBalanceHandler);
leavesRouter.get('/balance/:employeeId', requireAuth, getEmployeeBalanceHandler);
leavesRouter.patch(
  '/balance/:employeeId',
  requireAuth,
  requireRole('admin'),
  setAllowanceHandler,
);

// Approvals (Step 4). Both are manager/admin at the route; the decide endpoint
// additionally enforces record-level authority (approver↔requester) in the
// service. /approvals is a literal path, declared before the :id catch-all.
leavesRouter.get(
  '/approvals',
  requireAuth,
  requireRole('manager', 'admin'),
  listApprovalQueueHandler,
);
leavesRouter.post(
  '/:id/decision',
  requireAuth,
  requireRole('manager', 'admin'),
  decideLeaveHandler,
);

// Team calendar (Step 5). All authenticated roles may view company-wide approved
// absences; the narrow DTO is the privacy boundary. A literal path, declared
// before the trailing :id catch-all so it isn't shadowed.
leavesRouter.get('/calendar', requireAuth, listTeamCalendarHandler);

// Keep the catch-all :id param route last so it can't shadow /balance above.
leavesRouter.delete('/:id', requireAuth, cancelLeaveHandler);
