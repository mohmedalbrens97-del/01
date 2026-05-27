import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth.js';
import { makeForcePasswordChangeGate } from './middleware/forcePasswordChangeGate.js';
import { accountRouter } from './routes/account.js';
import { adminRouter } from './routes/admin.js';

const app = express();
const port = Number(process.env.PORT) || 3000;

const clientUrl = process.env.CLIENT_URL;
if (!clientUrl)
  throw new Error('CLIENT_URL is not defined — add it to server/.env');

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
    origin: clientUrl,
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
app.use('/api/admin', adminRouter);

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
