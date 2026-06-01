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

export interface LeaveDecisionContext {
  // The viewer's role.
  role: string;
  // Is the viewer the employee who filed the request? Nobody decides their own.
  isOwner: boolean;
  // The role of the person who filed the request.
  requesterRole: string;
  // Is the viewer the requester's direct manager?
  isManagerOfRequester: boolean;
}

/**
 * Who may DECIDE (approve/reject) a leave request:
 *  - An employee's request → their direct manager OR any admin.
 *  - A manager's own request → an admin only (not a peer manager).
 *  - An admin's own request → another admin.
 *  - Nobody decides their own request.
 * The route still requires the manager/admin role; this is the record-level
 * check that requireRole cannot express.
 */
export function canDecideLeaveRequest(ctx: LeaveDecisionContext): boolean {
  if (ctx.isOwner) return false;
  if (ctx.role === 'admin') return true;
  if (ctx.role === 'manager') {
    return ctx.requesterRole === 'employee' && ctx.isManagerOfRequester;
  }
  return false;
}
