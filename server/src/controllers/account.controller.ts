import type { Request, Response } from 'express';
import { changePasswordSchema } from '../validation/account.schema.js';
import { changePassword } from '../services/account.service.js';
import { z } from 'zod';
import { ValidationError } from '../http/errors.js';

// POST /api/account/change-password — validate the body, then delegate to the
// service. requireAuth guarantees req.user; service errors propagate to the
// central errorHandler.
export async function changePasswordHandler(req: Request, res: Response) {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }

  // requireAuth guarantees req.user; assert for the type-checker.
  const userId = req.user!.id;
  await changePassword(userId, req.headers, parsed.data);

  res.status(200).json({ ok: true });
}
