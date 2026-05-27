import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';

// Test-only helper for the e2e password-reset spec. The reset token is never
// returned by the API (only emailed / dev-console-logged), so the e2e test asks
// the database for the most recent unexpired reset token for a given email.
// Not wired into the app — invoked via
// `npm run e2e:reset-token --workspace=server -- <email>` from the e2e helpers.
async function main() {
  const email = process.argv[2];
  if (!email) throw new Error('usage: e2e-reset-token <email>');

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`no user found for ${email}`);

  // Better Auth stores reset tokens as a Verification row: identifier
  // `reset-password:<token>`, value = the user id (see better-auth password
  // route). Grab the freshest one that hasn't expired yet.
  const row = await prisma.verification.findFirst({
    where: {
      identifier: { startsWith: 'reset-password:' },
      value: user.id,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (!row) throw new Error(`no active reset token for ${email}`);

  // Print only the bare token (no trailing newline) so the caller can use it
  // straight from stdout.
  process.stdout.write(row.identifier.replace('reset-password:', ''));
}

try {
  await main();
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
