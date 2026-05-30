import { describe, it, expect } from 'vitest';

import {
  emailField,
  newPasswordField,
  confirmPasswordField,
  loginPasswordField,
  currentPasswordField,
  nameField,
  roleField,
  passwordsMatch,
  passwordsMatchError,
} from '@/lib/validation';
import { Role } from '@/types';

// First validation message for a failing parse (or undefined when it passes).
function firstError(
  schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { message: string }[] } } },
  value: unknown,
) {
  const result = schema.safeParse(value);
  return result.success ? undefined : result.error!.issues[0].message;
}

describe('emailField', () => {
  it('trims surrounding whitespace from a valid address', () => {
    const result = emailField.safeParse('  user@example.com  ');
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe('user@example.com');
  });

  it('requires a value', () => {
    expect(firstError(emailField, '   ')).toBe('Email is required');
  });

  it('rejects a malformed address', () => {
    expect(firstError(emailField, 'not-an-email')).toBe('Enter a valid email address');
  });

  it('rejects an address over the RFC length cap', () => {
    const tooLong = `${'a'.repeat(250)}@example.com`;
    expect(firstError(emailField, tooLong)).toBe('Email is too long');
  });
});

describe('newPasswordField', () => {
  it('accepts a password meeting every rule', () => {
    expect(newPasswordField.safeParse('Passw0rd').success).toBe(true);
  });

  it('requires at least 8 characters', () => {
    expect(firstError(newPasswordField, 'Pas0wd')).toBe('At least 8 characters');
  });

  it('rejects more than 128 characters', () => {
    expect(firstError(newPasswordField, `A1${'a'.repeat(130)}`)).toBe('At most 128 characters');
  });

  it('requires a lowercase letter', () => {
    expect(firstError(newPasswordField, 'PASSW0RD')).toBe('Add a lowercase letter');
  });

  it('requires an uppercase letter', () => {
    expect(firstError(newPasswordField, 'passw0rd')).toBe('Add an uppercase letter');
  });

  it('requires a digit', () => {
    expect(firstError(newPasswordField, 'Password')).toBe('Add a number');
  });
});

describe('confirmPasswordField', () => {
  it('requires a value', () => {
    expect(firstError(confirmPasswordField, '')).toBe('Re-enter your new password');
  });

  it('accepts any non-empty value (matching is a separate refine)', () => {
    expect(confirmPasswordField.safeParse('whatever').success).toBe(true);
  });
});

describe('loginPasswordField', () => {
  it('requires a value', () => {
    expect(firstError(loginPasswordField, '')).toBe('Password is required');
  });

  it('rejects more than 128 characters', () => {
    expect(firstError(loginPasswordField, 'a'.repeat(129))).toBe('Password is too long');
  });

  it('accepts any password, even a weak one (login must not leak the policy)', () => {
    expect(loginPasswordField.safeParse('weak').success).toBe(true);
  });
});

describe('currentPasswordField', () => {
  it('requires a value', () => {
    expect(firstError(currentPasswordField, '')).toBe('Enter your current password');
  });

  it('accepts an admin-issued temp password (no strength policy)', () => {
    expect(currentPasswordField.safeParse('Temp-1234').success).toBe(true);
  });
});

describe('nameField', () => {
  it('trims and accepts a normal name', () => {
    const result = nameField.safeParse('  Ada Lovelace  ');
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe('Ada Lovelace');
  });

  it('requires a value', () => {
    expect(firstError(nameField, '   ')).toBe('Name is required');
  });

  it('rejects a name over 100 characters', () => {
    expect(firstError(nameField, 'a'.repeat(101))).toBe('Name is too long');
  });
});

describe('roleField', () => {
  it('accepts each known role', () => {
    for (const role of Object.values(Role)) {
      expect(roleField.safeParse(role).success).toBe(true);
    }
  });

  it('rejects an unknown role', () => {
    expect(roleField.safeParse('superuser').success).toBe(false);
  });
});

describe('passwordsMatch', () => {
  it('is true when the new password and its confirmation are equal', () => {
    expect(passwordsMatch({ newPassword: 'Passw0rd', confirmNewPassword: 'Passw0rd' })).toBe(true);
  });

  it('is false when they differ', () => {
    expect(passwordsMatch({ newPassword: 'Passw0rd', confirmNewPassword: 'Passw0rdX' })).toBe(false);
  });

  it('targets the confirmation field for the error', () => {
    expect(passwordsMatchError.path).toEqual(['confirmNewPassword']);
    expect(passwordsMatchError.message).toBe('Passwords do not match');
  });
});
