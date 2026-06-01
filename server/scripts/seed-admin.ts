import 'dotenv/config';
import { auth } from '../src/lib/auth.js';
import { prisma } from '../src/lib/prisma.js';

// Starter departments so the directory filter + edit-form selects aren't empty
// in a demo. Idempotent (unique name). Full department CRUD lands later.
const STARTER_DEPARTMENTS = ['Engineering', 'Sales', 'HR', 'Finance', 'Operations'];

async function seedDepartments() {
  for (const name of STARTER_DEPARTMENTS) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log(`Seeded ${STARTER_DEPARTMENTS.length} departments (idempotent).`);
}

// The two MVP leave types (Phase 3). Admin can add/edit more from the config
// panel. Idempotent on the unique name; only seeds the defaultAllocation on
// first insert so a later Admin edit isn't overwritten by re-seeding.
const STARTER_LEAVE_TYPES = [
  { name: 'Annual', defaultAllocation: 20 },
  { name: 'Sick', defaultAllocation: 10 },
];

async function seedLeaveTypes() {
  for (const { name, defaultAllocation } of STARTER_LEAVE_TYPES) {
    await prisma.leaveType.upsert({
      where: { name },
      update: {},
      create: { name, defaultAllocation },
    });
  }
  console.log(`Seeded ${STARTER_LEAVE_TYPES.length} leave types (idempotent).`);
}

async function main() {
  await seedDepartments();
  await seedLeaveTypes();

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
    // User is there; make sure the 1:1 Employee profile exists too (e.g. for
    // admins seeded before Phase 2 added the Employee model).
    await prisma.employee.upsert({
      where: { userId: existing.id },
      update: {},
      create: { userId: existing.id },
    });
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

  // Phase 2: every User has a 1:1 Employee profile. HR fields left null —
  // they're filled in later (employee edits basic info, Admin sets job fields).
  await prisma.employee.create({ data: { userId: user.id } });

  // Don't echo the password — it's owned by .env now, the operator already has it.
  console.log(`Created admin: ${email} (id=${user.id})`);
}

try {
  await main();
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
