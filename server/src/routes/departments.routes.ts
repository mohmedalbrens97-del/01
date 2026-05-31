import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listDepartmentsHandler } from '../controllers/departments.controller.js';

export const departmentsRouter = Router();

// Read-only; any authenticated user may list departments (needed to populate the
// directory filter and the edit-form select).
departmentsRouter.get('/', requireAuth, listDepartmentsHandler);
