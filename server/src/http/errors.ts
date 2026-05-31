/**
 * Application error hierarchy.
 *
 * Services and controllers throw these; the central errorHandler middleware
 * (middleware/errorHandler.ts) serializes them to the HTTP response. Each error
 * carries the exact `statusCode` + JSON `body` the route used to write inline,
 * so the wire format is preserved after extracting the logic into services.
 *
 * Anything that is NOT an AppError is treated as unexpected by the handler and
 * becomes a 500 INTERNAL_ERROR — never leaking internals to the client.
 */
export abstract class AppError extends Error {
  abstract readonly statusCode: number;
  abstract readonly body: Record<string, unknown>;
}

/** 400 — request body failed Zod validation. */
export class ValidationError extends AppError {
  readonly statusCode = 400;
  readonly body: Record<string, unknown>;

  constructor(fieldErrors: Record<string, string[] | undefined>) {
    super('VALIDATION_ERROR');
    this.body = { error: 'VALIDATION_ERROR', fieldErrors };
  }
}

/** 409 — User.email unique constraint hit (P2002) on account creation. */
export class EmailTakenError extends AppError {
  readonly statusCode = 409;
  readonly body = {
    error: 'EMAIL_TAKEN',
    message: 'An account with that email already exists.',
  };

  constructor() {
    super('EMAIL_TAKEN');
  }
}

/** 403 — caller is authenticated but not allowed to perform this action
 *  (e.g. editing a field outside their split-edit rights, or another user's
 *  record). Distinct from requireRole's coarse route-level 403. */
export class ForbiddenError extends AppError {
  readonly statusCode = 403;
  readonly body: Record<string, unknown>;

  constructor(message = 'You do not have permission to perform this action.') {
    super('FORBIDDEN');
    this.body = { error: 'FORBIDDEN', message };
  }
}

/** 404 — the requested record does not exist. Generic on purpose: don't reveal
 *  whether an id exists to a caller who shouldn't know. */
export class NotFoundError extends AppError {
  readonly statusCode = 404;
  readonly body: Record<string, unknown>;

  constructor(message = 'Not found.') {
    super('NOT_FOUND');
    this.body = { error: 'NOT_FOUND', message };
  }
}

/** 400 — Better Auth rejected the supplied current password on change. */
export class InvalidCurrentPasswordError extends AppError {
  readonly statusCode = 400;
  readonly body = {
    error: 'INVALID_CURRENT_PASSWORD',
    message: 'Your current password is incorrect.',
  };

  constructor() {
    super('INVALID_CURRENT_PASSWORD');
  }
}
