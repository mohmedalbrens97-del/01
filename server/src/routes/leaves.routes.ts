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

// Keep the catch-all :id param route last so it can't shadow /balance above.
leavesRouter.delete('/:id', requireAuth, cancelLeaveHandler);
