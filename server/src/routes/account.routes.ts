import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { changePasswordHandler } from '../controllers/account.controller.js';

export const accountRouter = Router();

// POST /api/account/change-password
// Authenticated self-service password change. requireAuth allows this path
// through even while `mustChangePassword` is set (it special-cases any route
// ending in /change-password), which is what makes the forced-change flow
// reachable.
accountRouter.post('/change-password', requireAuth, changePasswordHandler);
