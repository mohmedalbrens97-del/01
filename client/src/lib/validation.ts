import { z } from 'zod';

// Shared Zod field fragments for the auth forms. Each page composes these into
// its own schema (with page-specific cross-field `.refine`s). Messages are kept
// identical to what the pages rendered before extraction.

// Email rule used by Login, ForgotPassword, and CreateUser. Trim copy/paste or
// autofill whitespace, cap at the RFC 5321 length, then validate format on the
// trimmed value (which is what flows on to the server).
export const emailField = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(254, 'Email is too long')
  .pipe(z.email('Enter a valid email address'));

// New-password policy used by ResetPassword and ChangePassword. Bounds (8–128)
// sit within Better Auth's password limits, so a value that passes here is never
// rejected for length by the server.
export const newPasswordField = z
  .string()
  .min(8, 'At least 8 characters')
  .max(128, 'At most 128 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[0-9]/, 'Add a number');
