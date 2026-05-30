import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { createUserHandler } from '../controllers/users.controller.js';

export const usersRouter = Router();

// POST /api/admin/users — admin-only account creation.
// Guarded twice: requireAuth (valid session) + requireRole('admin'). RBAC is
// enforced server-side here; a client-side role check is never trusted.
usersRouter.post('/users', requireAuth, requireRole('admin'), createUserHandler);
