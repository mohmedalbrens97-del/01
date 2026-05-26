import { execSync } from 'node:child_process';

// Provision DB fixtures before the e2e suite runs. Delegates to the server's
// seed script (so all DB + Better Auth password-hashing logic stays in one
// place): ensures the seeded admin exists and resets the force-change fixture
// user to a known state. SEED_FIXTURES=true unlocks the (dev/e2e-only) fixture.
//
// Note: the force-change spec is destructive (it changes the fixture's
// password). This setup re-seeds on every `playwright test` run, so the suite
// is repeatable — but in-run retries do not re-seed.
export default function globalSetup() {
  execSync('npm run seed --workspace=server', {
    stdio: 'inherit',
    env: { ...process.env, SEED_FIXTURES: 'true' },
  });
}
