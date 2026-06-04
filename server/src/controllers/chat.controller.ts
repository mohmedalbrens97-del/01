import type { Request, Response } from 'express';
import { z } from 'zod';
import { askQuestionSchema } from '../validation/chat.schema.js';
import { answerPolicyQuestion } from '../services/chat.service.js';
import { ValidationError } from '../http/errors.js';

// POST /api/chat — answer an employee's HR policy question (RAG over the
// uploaded policy docs). Route-guarded to authenticated employees; the service
// reads only organization-wide policy data, no per-user records.
export async function askQuestionHandler(req: Request, res: Response) {
  const parsed = askQuestionSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ValidationError(z.flattenError(parsed.error).fieldErrors);
  }
  res.json(await answerPolicyQuestion(parsed.data));
}
