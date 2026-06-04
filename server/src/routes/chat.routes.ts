import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { askQuestionHandler } from '../controllers/chat.controller.js';

export const chatRouter = Router();

// AI Q&A Bot (Phase 5, Step 2). Open to every authenticated user — admins and
// managers ask the same HR-policy questions as employees, so the chat is gated
// by auth only, with no role restriction. (This deliberately widens CLAUDE.md
// §5's "Employees only" framing.) It stays separate from the Admin-only
// policy-doc management routes that feed it. Auth is enforced server-side; a
// client-side check is never trusted.
chatRouter.post('/', requireAuth, askQuestionHandler);
