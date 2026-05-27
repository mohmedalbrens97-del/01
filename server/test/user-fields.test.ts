import { describe, it, expect } from 'vitest';
import { userAdditionalFields } from '../src/lib/user-fields';

// Locks the security invariant after dropping the admin plugin: both extra user
// fields must be server-controlled. If `role` ever became input:true, a
// logged-in user could self-assign `role: 'admin'` via Better Auth's core
// update-user endpoint and escalate privilege.
describe('user additional fields', () => {
  it('keeps role server-controlled (input:false) so it cannot be self-assigned', () => {
    expect(userAdditionalFields.role.input).toBe(false);
  });

  it('defaults role to the least-privileged employee', () => {
    expect(userAdditionalFields.role.defaultValue).toBe('employee');
  });

  it('keeps mustChangePassword server-controlled (input:false)', () => {
    expect(userAdditionalFields.mustChangePassword.input).toBe(false);
  });
});
