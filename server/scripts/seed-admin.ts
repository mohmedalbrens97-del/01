import 'dotenv/config';
import { auth } from '../src/lib/auth.js';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME ?? 'HR Admin';

  // Fail loudly instead of silently seeding a hardcoded/weak admin credential.
  if (!email || !password) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in server/.env before seeding.',
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`User ${email} already exists (id=${existing.id}) — skipping.`);
    return;
  }

  // Better Auth owns the password hashing format; reuse it so credential
  // login verifies correctly.
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(password);

  const user = await prisma.user.create({
    data: {
      email,
      name,
      role: 'admin',
      emailVerified: true,
      mustChangePassword: false,
    },
  });

  await prisma.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: 'credential',
      password: hash,
    },
  });

  // Don't echo the password — it's owned by .env now, the operator already has it.
  console.log(`Created admin: ${email} (id=${user.id})`);
}

// Dev/e2e only: provision a known employee whose password must be changed on
// first login, so the (destructive) force-change e2e flow has a fixture. Gated
// behind SEED_FIXTURES=true (set by the Playwright global setup) and refused in
// production so a known-password account never lands in a real database.
async function seedForceChangeFixture() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed test fixtures in production (SEED_FIXTURES).');
  }

  const email = process.env.SEED_FIXTURE_EMAIL ?? 'newhire@example.com';
  const password = process.env.SEED_FIXTURE_PASSWORD ?? 'Temp0rary!23';
  const name = 'New Hire (force-change fixture)';

  // Reset to a known state every run so the change-password e2e is repeatable:
  // drop any prior fixture user (cascades to its account + sessions) and
  // recreate it with a temp password and the force-change flag set.
  await prisma.user.deleteMany({ where: { email } });

  const ctx = await auth.$context;
  const hash = await ctx.password.hash(password);

  const user = await prisma.user.create({
    data: {
      email,
      name,
      role: 'employee',
      emailVerified: true,
      mustChangePassword: true,
    },
  });

  await prisma.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: 'credential',
      password: hash,
    },
  });

  console.log(`Seeded force-change fixture: ${email} (id=${user.id})`);
}

try {
  await main();
  if (process.env.SEED_FIXTURES === 'true') {
    await seedForceChangeFixture();
  }
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
