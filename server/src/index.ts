import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth.js';

const app = express();
const port = Number(process.env.PORT) || 3000;

const clientUrl = process.env.CLIENT_URL;
if (!clientUrl) throw new Error('CLIENT_URL is not defined — add it to server/.env');

app.use(
  cors({
    origin: clientUrl,
    credentials: true, // Required: Better Auth sends session cookies
  }),
);

// Better Auth handler — must be registered BEFORE express.json()
// Express v5 wildcard syntax: {*any}
app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
