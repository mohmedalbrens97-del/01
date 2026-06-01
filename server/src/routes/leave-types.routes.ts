import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  listLeaveTypesHandler,
  createLeaveTypeHandler,
  updateLeaveTypeHandler,
  deactivateLeaveTypeHandler,
} from '../controllers/leave-types.controller.js';

export const leaveTypesRouter = Router();

// Read: any authenticated user (the leave-request form needs the active types).
// Inactive types are only included for admins (?all=true), enforced in the
// controller.
leaveTypesRouter.get('/', requireAuth, listLeaveTypesHandler);

// Management: admin-only. RBAC is enforced server-side here (requireRole); a
// client-side role check is never trusted. DELETE soft-deletes (deactivate).
leaveTypesRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  createLeaveTypeHandler,
);
leaveTypesRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  updateLeaveTypeHandler,
);
leaveTypesRouter.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  deactivateLeaveTypeHandler,
);
