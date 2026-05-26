import 'dotenv/config';
import { auth } from '../src/lib/auth.js';
import { prisma } from '../src/lib/prisma.js';

const EMAIL = 'admin@example.com';
const PASSWORD = 'Passw0rd!23';
const NAME = 'HR Admin';

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: EMAIL } });
  if (existing) {
    console.log(`User ${EMAIL} already exists (id=${existing.id}) — skipping.`);
    return;
  }

  // Better Auth owns the password hashing format; reuse it so credential
  // login verifies correctly.
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(PASSWORD);

  const user = await prisma.user.create({
    data: {
      email: EMAIL,
      name: NAME,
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

  console.log(`Created admin: ${EMAIL} / ${PASSWORD} (id=${user.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
