import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import {
  makeForcePasswordChangeGate,
  type SessionLookup,
} from '../src/middleware/forcePasswordChangeGate';

const pending: SessionLookup = () =>
  Promise.resolve({ user: { mustChangePassword: true } });
const changed: SessionLookup = () =>
  Promise.resolve({ user: { mustChangePassword: false } });
const noSession: SessionLookup = () => Promise.resolve(null);
const failing: SessionLookup = () => Promise.reject(new Error('db down'));

function harness(path: string, getSession: SessionLookup) {
  const gate = makeForcePasswordChangeGate(getSession);
  const req = { path, headers: {} } as Request;
  const status = vi.fn();
  const json = vi.fn();
  const res = { status, json };
  status.mockReturnValue(res);
  json.mockReturnValue(res);
  const next = vi.fn();
  return {
    status,
    json,
    next,
    call: () =>
      gate(req, res as unknown as Response, next as unknown as NextFunction),
  };
}

// Locks H1: the force-change gate must cover the Better Auth /api/auth/* subtree.
describe('forcePasswordChangeGate', () => {
  it('blocks a force-change-pending session on a non-allowlisted path with 403', async () => {
    const h = harness('/api/auth/admin/set-role', pending);
    await h.call();
    expect(h.status).toHaveBeenCalledWith(403);
    expect(h.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'PASSWORD_CHANGE_REQUIRED' }),
    );
    expect(h.next).not.toHaveBeenCalled();
  });

  it('blocks any other authenticated /api/auth/* path while pending', async () => {
    const h = harness('/api/auth/list-sessions', pending);
    await h.call();
    expect(h.status).toHaveBeenCalledWith(403);
    expect(h.next).not.toHaveBeenCalled();
  });

  it.each(['/api/auth/get-session', '/api/auth/sign-out'])(
    'lets %s through even while a password change is pending',
    async (path) => {
      const h = harness(path, pending);
      await h.call();
      expect(h.next).toHaveBeenCalledOnce();
      expect(h.status).not.toHaveBeenCalled();
    },
  );

  it('lets a non-pending session proceed', async () => {
    const h = harness('/api/auth/list-sessions', changed);
    await h.call();
    expect(h.next).toHaveBeenCalledOnce();
    expect(h.status).not.toHaveBeenCalled();
  });

  it('lets unauthenticated requests (no session) through, e.g. sign-in', async () => {
    const h = harness('/api/auth/sign-in/email', noSession);
    await h.call();
    expect(h.next).toHaveBeenCalledOnce();
    expect(h.status).not.toHaveBeenCalled();
  });

  it('fails open on a session-lookup error rather than breaking auth', async () => {
    const h = harness('/api/auth/sign-in/email', failing);
    await h.call();
    expect(h.next).toHaveBeenCalledOnce();
    expect(h.status).not.toHaveBeenCalled();
  });
});
