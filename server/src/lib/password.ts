import { randomBytes } from 'node:crypto';

// Generates a strong temporary password for an admin-created account. It only
// needs to be unguessable (the new hire must replace it on first login via
// mustChangePassword), not memorable. ~16 base64url chars of CSPRNG entropy
// plus a fixed "Aa1" suffix that guarantees the new-password policy is always
// satisfied (>= 8 chars with an upper, a lower, and a digit — see
// routes/account.ts). The suffix's predictability is irrelevant next to the
// random prefix's entropy.
export function generateTempPassword(): string {
  const core = randomBytes(12)
    .toString('base64url')
    .replace(/[^a-zA-Z0-9]/g, '');
  return `${core}Aa1`;
}
