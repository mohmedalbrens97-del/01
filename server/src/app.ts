import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { env } from './config/env.js';
import { auth } from './lib/auth.js';
import { makeForcePasswordChangeGate } from './middleware/forcePasswordChangeGate.js';
import { errorHandler } from './middleware/errorHandler.js';
import { accountRouter } from './routes/account.routes.js';
import { usersRouter } from './routes/users.routes.js';
import { employeesRouter } from './routes/employees.routes.js';
import { departmentsRouter } from './routes/departments.routes.js';
import { leaveTypesRouter } from './routes/leave-types.routes.js';
import { leavesRouter } from './routes/leaves.routes.js';
import { policyDocumentsRouter } from './routes/policy-documents.routes.js';
import { chatRouter } from './routes/chat.routes.js';

/**
 * Builds and returns the configured Express app — without binding a port. The
 * listen() call lives in server.ts, so this module can be imported directly by
 * Supertest integration tests.
 */
export function createApp() {
  const app = express();

  // Security headers — first, so every response (including the Better Auth
  // handler and CORS preflights) carries them. Helmet defaults are safe for a
  // JSON API: nosniff, no-framing (clickjacking), Referrer-Policy, and HSTS.
  // HSTS is a no-op over plain HTTP in local dev and only takes effect once the
  // API is served over HTTPS in production. The default Cross-Origin-Resource-
  // Policy does NOT block the SPA: cross-origin fetches use CORS mode (handled
  // below), to which CORP doesn't apply.
  app.use(helmet());

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true, // Required: Better Auth sends session cookies
      // Let the browser read Better Auth's rate-limit header on 429 responses so
      // the login form can show how long to wait. Custom headers are hidden
      // cross-origin unless explicitly exposed.
      exposedHeaders: ['X-Retry-After'],
    }),
  );

  // Better Auth handler — must be registered BEFORE express.json()
  // Express v5 wildcard syntax: {*any}
  // The force-change gate runs first: requireAuth only guards our custom routes,
  // so without this a temp-password session could drive Better Auth's own
  // endpoints before completing the forced password change.
  const forcePasswordChangeGate = makeForcePasswordChangeGate((req) =>
    auth.api.getSession({ headers: req.headers }),
  );
  app.all('/api/auth/{*any}', forcePasswordChangeGate, toNodeHandler(auth));

  app.use(express.json());

  // Custom API routes (parsed JSON bodies, guarded by requireAuth per-route).
  app.use('/api/account', accountRouter);
  app.use('/api/admin', usersRouter);
  app.use('/api/employees', employeesRouter);
  app.use('/api/departments', departmentsRouter);
  app.use('/api/leave-types', leaveTypesRouter);
  app.use('/api/leaves', leavesRouter);
  app.use('/api/policy-documents', policyDocumentsRouter);
  app.use('/api/chat', chatRouter);

  // Central error handler — mounted last so it catches errors from every route.
  app.use(errorHandler);

  return app;
}
