import { describe, it, expect } from 'vitest';
import {
  canViewLeaveRequest,
  canDecideLeaveRequest,
} from '../src/lib/leave-access';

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

describe('canDecideLeaveRequest', () => {
  // Base context: an admin deciding some employee's request. Each test overrides
  // only the fields it cares about.
  const ctx = {
    role: 'admin',
    isOwner: false,
    requesterRole: 'employee',
    isManagerOfRequester: false,
  };

  it('nobody may decide their own request — even an admin', () => {
    expect(canDecideLeaveRequest({ ...ctx, isOwner: true })).toBe(false);
    expect(
      canDecideLeaveRequest({
        ...ctx,
        role: 'manager',
        isOwner: true,
        isManagerOfRequester: true,
      }),
    ).toBe(false);
  });

  it("an admin may decide any other person's request", () => {
    expect(canDecideLeaveRequest(ctx)).toBe(true);
    // Including a manager's own request (admin-only authority).
    expect(
      canDecideLeaveRequest({ ...ctx, requesterRole: 'manager' }),
    ).toBe(true);
  });

  it("a manager may decide their direct report's (employee) request", () => {
    expect(
      canDecideLeaveRequest({
        ...ctx,
        role: 'manager',
        isManagerOfRequester: true,
      }),
    ).toBe(true);
  });

  it('a manager may not decide an employee who is not their report', () => {
    expect(
      canDecideLeaveRequest({
        ...ctx,
        role: 'manager',
        isManagerOfRequester: false,
      }),
    ).toBe(false);
  });

  it("a manager may not decide another manager's request (admin-only)", () => {
    expect(
      canDecideLeaveRequest({
        ...ctx,
        role: 'manager',
        requesterRole: 'manager',
        isManagerOfRequester: true,
      }),
    ).toBe(false);
  });

  it('an employee may never decide a request', () => {
    expect(canDecideLeaveRequest({ ...ctx, role: 'employee' })).toBe(false);
  });
});
