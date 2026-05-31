import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  listEmployeesHandler,
  getEmployeeHandler,
  updateEmployeeHandler,
} from '../controllers/employees.controller.js';

export const employeesRouter = Router();

// All employee routes require a valid (non-force-change) session. Field- and
// record-level authorization is enforced per request inside the service — the
// directory is visible to every authenticated user, detail and edits are not.
employeesRouter.get('/', requireAuth, listEmployeesHandler);
employeesRouter.get('/:id', requireAuth, getEmployeeHandler);
employeesRouter.patch('/:id', requireAuth, updateEmployeeHandler);
