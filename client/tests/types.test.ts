import { describe, it, expect } from 'vitest';

import { Role, ROLE_LABELS, MutationMode } from '@/types';

describe('Role / ROLE_LABELS', () => {
  it('exposes the three roles', () => {
    expect(Object.values(Role).sort()).toEqual(['admin', 'employee', 'manager']);
  });

  it('has a non-empty label for every role (exhaustive)', () => {
    for (const role of Object.values(Role)) {
      // `role` is one of Role's own values, not external input — safe index.
      // eslint-disable-next-line security/detect-object-injection
      expect(ROLE_LABELS[role]).toBeTruthy();
    }
    expect(Object.keys(ROLE_LABELS).sort()).toEqual(Object.values(Role).sort());
  });

  it('maps roles to their human-readable labels', () => {
    expect(ROLE_LABELS[Role.Employee]).toBe('Employee');
    expect(ROLE_LABELS[Role.Manager]).toBe('Manager');
    expect(ROLE_LABELS[Role.Admin]).toBe('Admin');
  });
});

describe('MutationMode', () => {
  it('exposes create and update modes', () => {
    expect(MutationMode.Create).toBe('create');
    expect(MutationMode.Update).toBe('update');
  });
});
