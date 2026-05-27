import { defineConfig } from 'vitest/config';

// Server unit tests. These are pure (no database, no live auth instance): the
// access-control config is asserted directly, and the force-change gate is
// driven through an injected session lookup. HTTP-level integration tests
// (Supertest against a real Postgres) belong with the test-DB harness.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
