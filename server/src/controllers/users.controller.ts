import type { Request, Response } from 'express';
import { createUserSchema } from '../validation/users.schema.js';
import { createUser } from '../services/users.service.js';
import { z } from 'zod';
import { ValidationError } from '../http/errors.js';

// POST /api/admin/users — validate the body, then delegate to the service.
// Service errors (e.g. EmailTakenError) and unexpected failures propagate to the
// central errorHandler (Express 5 forwards async rejections automatically).
export async function createUserHandler(req: Request, res: Response) {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }

  const result = await createUser(parsed.data);
  res.status(201).json(result);
}
