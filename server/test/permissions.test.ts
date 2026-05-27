import { describe, it, expect } from 'vitest';
import { adminRole, managerRole, employeeRole } from '../src/lib/permissions';

// Locks Option A: the Better Auth admin plugin's dangerous endpoints must stay
// closed. If anyone widens the admin role (or restores the plugin defaults),
// these assertions fail in CI.
describe('admin plugin access control', () => {
  describe('admin role', () => {
    it('may create and list users (the only operations we route through the plugin)', () => {
      expect(adminRole.authorize({ user: ['create'] }).success).toBe(true);
      expect(adminRole.authorize({ user: ['list'] }).success).toBe(true);
    });

    it.each([
      'set-role',
      'impersonate',
      'set-password',
      'ban',
      'delete',
    ] as const)('must NOT be allowed to %s users', (action) => {
      expect(adminRole.authorize({ user: [action] }).success).toBe(false);
    });

    it('must NOT manage sessions (revoke/list/delete)', () => {
      expect(adminRole.authorize({ session: ['revoke'] }).success).toBe(false);
      expect(adminRole.authorize({ session: ['list'] }).success).toBe(false);
      expect(adminRole.authorize({ session: ['delete'] }).success).toBe(false);
    });
  });

  describe('non-admin roles', () => {
    it('grant managers no user-administration permissions', () => {
      expect(managerRole.authorize({ user: ['create'] }).success).toBe(false);
      expect(managerRole.authorize({ user: ['list'] }).success).toBe(false);
      expect(managerRole.authorize({ user: ['set-role'] }).success).toBe(false);
    });

    it('grant employees no user-administration permissions', () => {
      expect(employeeRole.authorize({ user: ['create'] }).success).toBe(false);
      expect(employeeRole.authorize({ user: ['impersonate'] }).success).toBe(false);
    });
  });
});
