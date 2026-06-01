import { describe, it, expect } from 'vitest';
import { canViewLeaveRequest } from '../src/lib/leave-access';

describe('canViewLeaveRequest', () => {
  it('lets the owner view their own request', () => {
    expect(canViewLeaveRequest({ role: 'employee', isOwner: true })).toBe(true);
  });

  it('lets an admin view any request', () => {
    expect(
      canViewLeaveRequest({ role: 'admin', isOwner: false }),
    ).toBe(true);
  });

  it("lets the requester's manager view it", () => {
    expect(
      canViewLeaveRequest({
        role: 'manager',
        isOwner: false,
        isManagerOfRequester: true,
      }),
    ).toBe(true);
  });

  it('blocks a manager who is not the requester’s manager', () => {
    expect(
      canViewLeaveRequest({
        role: 'manager',
        isOwner: false,
        isManagerOfRequester: false,
      }),
    ).toBe(false);
  });

  it('blocks an unrelated employee', () => {
    expect(canViewLeaveRequest({ role: 'employee', isOwner: false })).toBe(
      false,
    );
  });
});
