import axios from 'axios';
import { env } from './env';

// Shared axios instance for our own JSON API (the custom Express routes). Better
// Auth keeps its own transport — this is only for /api/account, /api/admin, etc.
// `withCredentials` sends the session cookie cross-origin (the server's CORS
// allows credentials); the JSON content-type matches what the routes expect.
export const api = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});
