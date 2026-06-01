// Pure authorization helpers for leave requests. Mirrors the style of
// lib/employee-access.ts: no DB access, fully unit-testable. Step 2 only needs
// the owner-view rule; Step 4 extends this file with the approval rules
// (manager-of-requester / admin act-on checks).

export interface LeaveViewContext {
  role: string;
  // Is the viewer the employee who filed the request?
  isOwner: boolean;
  // Is the viewer the requester's direct manager?
  isManagerOfRequester?: boolean;
}

/**
 * Who may VIEW a leave request: the owner, the requester's manager, or an admin.
 * Step 2 reads only own requests, but the rule lands here so Step 4 (approval
 * queue) reuses it rather than reintroducing the concept.
 */
export function canViewLeaveRequest(ctx: LeaveViewContext): boolean {
  return ctx.role === 'admin' || ctx.isOwner || ctx.isManagerOfRequester === true;
}
