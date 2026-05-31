import { describe, it, expect } from 'vitest';
import {
  editableEmployeeFields,
  canViewEmployeeDetail,
  SELF_EDITABLE_FIELDS,
  ADMIN_ONLY_FIELDS,
} from '../src/lib/employee-access';

// Locks the split-edit-rights RBAC invariant for Employee Records: a non-admin
// may only ever edit their own basic info, and job/identity fields stay
// Admin-only. If this drifts, an employee could self-assign a job title,
// department, manager, or change the login email.
describe('editableEmployeeFields', () => {
  it('lets an admin edit every editable field', () => {
    const allowed = editableEmployeeFields({ role: 'admin', isSelf: false });
    for (const field of [...SELF_EDITABLE_FIELDS, ...ADMIN_ONLY_FIELDS]) {
      expect(allowed.has(field)).toBe(true);
    }
  });

  it('lets a user edit only their own basic fields', () => {
    const allowed = editableEmployeeFields({ role: 'employee', isSelf: true });
    expect([...allowed].sort()).toEqual([...SELF_EDITABLE_FIELDS].sort());
  });

  it('never lets a non-admin edit job/identity fields, even on their own record', () => {
    const allowed = editableEmployeeFields({ role: 'manager', isSelf: true });
    for (const field of ADMIN_ONLY_FIELDS) {
      expect(allowed.has(field)).toBe(false);
    }
    // email is the login identity → admin-only.
    expect(allowed.has('email' as never)).toBe(false);
  });

  it('gives a non-self non-admin no editable fields (manager viewing a report)', () => {
    expect(editableEmployeeFields({ role: 'manager', isSelf: false }).size).toBe(0);
    expect(editableEmployeeFields({ role: 'employee', isSelf: false }).size).toBe(0);
  });

  it('does not expose role as an editable field for anyone', () => {
    const admin = editableEmployeeFields({ role: 'admin', isSelf: true });
    expect(admin.has('role' as never)).toBe(false);
  });
});

describe('canViewEmployeeDetail', () => {
  it('shows detail to the record owner', () => {
    expect(
      canViewEmployeeDetail({ role: 'employee', isSelf: true, isManager: false }),
    ).toBe(true);
  });

  it("shows detail to the target's manager", () => {
    expect(
      canViewEmployeeDetail({ role: 'manager', isSelf: false, isManager: true }),
    ).toBe(true);
  });

  it('shows detail to an admin', () => {
    expect(
      canViewEmployeeDetail({ role: 'admin', isSelf: false, isManager: false }),
    ).toBe(true);
  });

  it('hides detail from an unrelated authenticated user', () => {
    expect(
      canViewEmployeeDetail({ role: 'employee', isSelf: false, isManager: false }),
    ).toBe(false);
    expect(
      canViewEmployeeDetail({ role: 'manager', isSelf: false, isManager: false }),
    ).toBe(false);
  });
});
