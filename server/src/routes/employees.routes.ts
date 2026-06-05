import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  listEmployeesHandler,
  getEmployeeHandler,
  updateEmployeeHandler,
  terminateEmployeeHandler,
  reactivateEmployeeHandler,
} from '../controllers/employees.controller.js';

export const employeesRouter = Router();

// All employee routes require a valid (non-force-change) session. Browsing the
// directory is limited to Admin/Manager at the route. Single-profile view and
// edits stay on requireAuth — the service gates them per request (an Employee
// may view/edit only their own record; detail fields are limited further).
employeesRouter.get('/', requireAuth, requireRole('admin', 'manager'), listEmployeesHandler);
employeesRouter.get('/:id', requireAuth, getEmployeeHandler);
employeesRouter.patch('/:id', requireAuth, updateEmployeeHandler);

// Offboard / rehire — Admin-only (soft-delete + reactivate). The service
// re-checks (no self-offboard, idempotent state) beyond this route guard.
employeesRouter.post('/:id/terminate', requireAuth, requireRole('admin'), terminateEmployeeHandler);
employeesRouter.post('/:id/reactivate', requireAuth, requireRole('admin'), reactivateEmployeeHandler);
