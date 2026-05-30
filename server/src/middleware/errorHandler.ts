import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../http/errors.js';

/**
 * Central error-handling middleware — mounted last in app.ts.
 *
 * Express 5 forwards rejected promises from async handlers here automatically,
 * so controllers no longer need their own try/catch: they throw (or let a
 * service throw) and this turns the error into the response.
 *
 * - Known AppError → its declared status + JSON body (preserves the exact wire
 *   format the routes used to write inline).
 * - Anything else → log it (same intent as the old per-route console.error) and
 *   return a generic 500 so internals never leak to the client.
 *
 * The unused `_req`/`_next` are required: Express only recognizes a function as
 * an error handler if it declares all four arguments.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express requires the 4-arg error-handler signature
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(err.body);
    return;
  }

  console.error('[error]', err);
  res.status(500).json({ error: 'INTERNAL_ERROR' });
}
