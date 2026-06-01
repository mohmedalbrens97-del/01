import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  createLeaveHandler,
  listMyLeaveHandler,
  cancelLeaveHandler,
} from '../controllers/leaves.controller.js';

export const leavesRouter = Router();

// Self-service leave (Step 2). All routes are plain requireAuth — any
// authenticated role files/views/cancels their OWN requests, and the service
// derives the employee from the session (never from input). Approval routes
// (requireRole manager/admin) arrive in Step 4.
leavesRouter.post('/', requireAuth, createLeaveHandler);
leavesRouter.get('/mine', requireAuth, listMyLeaveHandler);
leavesRouter.delete('/:id', requireAuth, cancelLeaveHandler);
