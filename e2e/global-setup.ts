import { execSync } from 'node:child_process';

// Ensure the seeded admin exists before the e2e suite — specs authenticate as
// admin and create any other users they need (e.g. the force-change user in
// change-password.spec.ts) through the real /api/admin/users endpoint, so no
// test-only DB fixtures live in the seed script.
export default function globalSetup() {
  execSync('npm run seed --workspace=server', { stdio: 'inherit' });
}
