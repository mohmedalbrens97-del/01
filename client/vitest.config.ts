import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Client unit + component tests. These are pure client-side: every network
// boundary (lib/auth-client, the api/* axios calls, the use* mutation hooks) is
// mocked in the tests, so no server is ever contacted, and jsdom supplies the DOM
// so no real browser is needed. Genuine browser+server flows stay in the
// Playwright e2e suite (../e2e). Mirrors the `@` alias from vite.config.ts.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
    // lib/env.ts validates this at import time; provide it so importing modules
    // that reach env (even transitively) never throws during a test run.
    env: {
      VITE_API_URL: 'http://localhost:3000',
    },
  },
});
