import { describe, it, expect, vi } from 'vitest';
import {
  resolveSubmitRecipients,
  getAdminEmails,
} from '../src/lib/leave-notify';

// resolveSubmitRecipients routes a submitted request to whoever can decide it,
// mirroring canDecideLeaveRequest. We pass a fake db (the helpers accept an
// injected client) so no real Prisma/DB is involved.

type Db = NonNullable<Parameters<typeof resolveSubmitRecipients>[1]>;

function fakeDb(opts: {
  managerEmail?: string | null;
  admins?: string[];
}): Db {
  return {
    employee: {
      findUnique: vi.fn().mockResolvedValue(
        opts.managerEmail === undefined
          ? null
          : { user: { email: opts.managerEmail } },
      ),
    },
    user: {
      findMany: vi
        .fn()
        .mockResolvedValue((opts.admins ?? []).map((email) => ({ email }))),
    },
  } as unknown as Db;
}

describe('resolveSubmitRecipients', () => {
  it('routes an employee with a manager to that manager', async () => {
    const db = fakeDb({ managerEmail: 'manager@example.com', admins: ['a@x.com'] });
    const to = await resolveSubmitRecipients(
      { requesterRole: 'employee', managerId: 'm1' },
      db,
    );
    expect(to).toEqual(['manager@example.com']);
  });

  it("routes a manager's own request to the admins", async () => {
    const db = fakeDb({ admins: ['a1@x.com', 'a2@x.com'] });
    const to = await resolveSubmitRecipients(
      { requesterRole: 'manager', managerId: 'm1' },
      db,
    );
    expect(to).toEqual(['a1@x.com', 'a2@x.com']);
  });

  it('routes an employee with no manager to the admins', async () => {
    const db = fakeDb({ admins: ['a1@x.com'] });
    const to = await resolveSubmitRecipients(
      { requesterRole: 'employee', managerId: null },
      db,
    );
    expect(to).toEqual(['a1@x.com']);
  });

  it('falls back to admins when the manager lookup comes back empty', async () => {
    // managerEmail undefined → employee.findUnique resolves null (manager unset
    // between submit and lookup).
    const db = fakeDb({ managerEmail: undefined, admins: ['a1@x.com'] });
    const to = await resolveSubmitRecipients(
      { requesterRole: 'employee', managerId: 'm1' },
      db,
    );
    expect(to).toEqual(['a1@x.com']);
  });
});

describe('getAdminEmails', () => {
  it('returns every admin email', async () => {
    const db = fakeDb({ admins: ['a1@x.com', 'a2@x.com'] });
    expect(await getAdminEmails(db)).toEqual(['a1@x.com', 'a2@x.com']);
  });
});
