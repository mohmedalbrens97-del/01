import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Exercises the delivery seam's environment branching. The email service imports
// config/env.ts (validated at module load), so each case sets process.env and
// dynamically imports a fresh module via vi.resetModules().

// Vars config/env.ts requires regardless of mail config.
const BASE_ENV = {
  BETTER_AUTH_SECRET: 'test-secret',
  BETTER_AUTH_URL: 'http://localhost:3000',
  CLIENT_URL: 'http://localhost:5173',
};

const sendMock = vi.fn();

// Mock the Resend SDK so no network call is made; the constructor yields an
// object whose emails.send is our spy. Must be a regular function (not an arrow)
// because the service calls `new Resend(...)` and arrows aren't constructors.
vi.mock('resend', () => ({
  Resend: vi.fn(function (this: { emails: { send: typeof sendMock } }) {
    this.emails = { send: sendMock };
  }),
}));

const MAIL_KEYS = [
  'NODE_ENV',
  'RESEND_API_KEY',
  'EMAIL_FROM',
  // Required in production by config/env.ts since the AI Q&A bot landed; the
  // production cases below set it so the shared env validation passes.
  'ANTHROPIC_API_KEY',
] as const;
const saved: Record<string, string | undefined> = {};

async function loadService(overrides: Record<string, string | undefined>) {
  vi.resetModules();
  for (const k of MAIL_KEYS) delete process.env[k];
  Object.assign(process.env, BASE_ENV, overrides);
  return import('../src/services/email.service');
}

beforeEach(() => {
  for (const k of [...MAIL_KEYS, ...Object.keys(BASE_ENV)]) saved[k] = process.env[k];
  sendMock.mockReset();
  sendMock.mockResolvedValue({ data: { id: 'email_1' }, error: null });
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('email delivery seam', () => {
  it('in dev, logs instead of calling Resend', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const svc = await loadService({ NODE_ENV: 'development' });

    await svc.sendWelcomeEmail({
      email: 'ada@example.com',
      name: 'Ada',
      tempPassword: 'Tmp-1234',
    });

    expect(sendMock).not.toHaveBeenCalled();
    // The dev hand-off line carries the temp password for a local admin.
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('Tmp-1234'),
    );
  });

  it('in production with a key, sends through Resend with the rendered HTML', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const svc = await loadService({
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_test_key',
      ANTHROPIC_API_KEY: 'sk-test',
    });

    await svc.sendPasswordResetEmail({
      email: 'ada@example.com',
      url: 'https://auth.example.com/reset?token=xyz',
    });

    expect(sendMock).toHaveBeenCalledTimes(1);
    const arg = sendMock.mock.calls[0][0] as {
      from: string;
      to: string;
      subject: string;
      html: string;
    };
    expect(arg.to).toBe('ada@example.com');
    // Falls back to the default sender when EMAIL_FROM is unset.
    expect(arg.from).toBe('HR Portal <onboarding@resend.dev>');
    expect(arg.html).toContain('https://auth.example.com/reset?token=xyz');
  });

  it('fails fast at config load in production without a key', async () => {
    await expect(loadService({ NODE_ENV: 'production' })).rejects.toThrow(
      /RESEND_API_KEY/,
    );
  });

  it('fans a leave-submitted email out to multiple admins in dev logs', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const svc = await loadService({ NODE_ENV: 'development' });

    await svc.sendLeaveSubmittedEmail({
      to: ['admin1@example.com', 'admin2@example.com'],
      requesterName: 'Grace Hopper',
      leaveTypeName: 'Annual',
      startDate: new Date('2026-06-03'),
      endDate: new Date('2026-06-05'),
      workingDays: 3,
    });

    expect(sendMock).not.toHaveBeenCalled();
    // Both recipients appear on the single dev log line.
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('admin1@example.com, admin2@example.com'),
    );
  });

  it('sends a leave-decision email through Resend in production', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const svc = await loadService({
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_test_key',
      ANTHROPIC_API_KEY: 'sk-test',
    });

    await svc.sendLeaveDecisionEmail({
      to: 'grace@example.com',
      employeeName: 'Grace Hopper',
      decision: 'approved',
      leaveTypeName: 'Annual',
      startDate: new Date('2026-06-03'),
      endDate: new Date('2026-06-03'),
      note: 'Enjoy',
    });

    expect(sendMock).toHaveBeenCalledTimes(1);
    const arg = sendMock.mock.calls[0][0] as { to: string; html: string };
    expect(arg.to).toBe('grace@example.com');
    expect(arg.html).toContain('approved');
  });

  it('passes an array recipient straight through to Resend', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const svc = await loadService({
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_test_key',
      ANTHROPIC_API_KEY: 'sk-test',
    });

    await svc.sendLeaveSubmittedEmail({
      to: ['admin1@example.com', 'admin2@example.com'],
      requesterName: 'Grace Hopper',
      leaveTypeName: 'Annual',
      startDate: new Date('2026-06-03'),
      endDate: new Date('2026-06-05'),
      workingDays: 3,
    });

    const arg = sendMock.mock.calls[0][0] as { to: string[] };
    expect(arg.to).toEqual(['admin1@example.com', 'admin2@example.com']);
  });

  it('never throws when Resend rejects the message', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    sendMock.mockResolvedValue({ data: null, error: { message: 'rate limited' } });
    const svc = await loadService({
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_test_key',
      ANTHROPIC_API_KEY: 'sk-test',
    });

    await expect(
      svc.sendWelcomeEmail({ email: 'a@b.com', name: 'A', tempPassword: 'x' }),
    ).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
  });
});
