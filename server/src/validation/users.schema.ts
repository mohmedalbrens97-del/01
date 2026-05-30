import { z } from 'zod';

// HR Admin creates all accounts — there is no self-registration (sign-up is
// disabled in auth.ts). Role is set at creation; the new hire gets a temp
// password and must change it on first login (mustChangePassword).
export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
  role: z.enum(['admin', 'manager', 'employee']),
});
