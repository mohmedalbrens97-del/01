import { describe, it, expect } from 'vitest';
import { decideLeaveRequestSchema } from '../src/validation/leaves.schema';

// Locks the input contract for POST /api/leaves/:id/decision: the decision is
// one of the two terminal states, a rejection must carry a reason (an approval
// note is optional), the note is bounded, and unknown keys are rejected (strict)
// so a client can't smuggle extra columns into the update.
describe('decideLeaveRequestSchema', () => {
  it('accepts an approval with no note', () => {
    expect(decideLeaveRequestSchema.safeParse({ decision: 'approved' }).success).toBe(
      true,
    );
  });

  it('accepts a rejection with a reason', () => {
    expect(
      decideLeaveRequestSchema.safeParse({
        decision: 'rejected',
        note: 'Coverage gap that week.',
      }).success,
    ).toBe(true);
  });

  it('rejects a rejection with no note, flagged on the note field', () => {
    const parsed = decideLeaveRequestSchema.safeParse({ decision: 'rejected' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0]?.path).toEqual(['note']);
    }
  });

  it('rejects a rejection with a whitespace-only note', () => {
    expect(
      decideLeaveRequestSchema.safeParse({ decision: 'rejected', note: '   ' })
        .success,
    ).toBe(false);
  });

  it('rejects a decision outside the allowed set', () => {
    expect(
      decideLeaveRequestSchema.safeParse({ decision: 'cancelled' }).success,
    ).toBe(false);
  });

  it('rejects a note over 500 characters', () => {
    expect(
      decideLeaveRequestSchema.safeParse({
        decision: 'rejected',
        note: 'x'.repeat(501),
      }).success,
    ).toBe(false);
  });

  it('rejects unknown keys (strict)', () => {
    expect(
      decideLeaveRequestSchema.safeParse({
        decision: 'approved',
        approverId: 'usr_self',
      }).success,
    ).toBe(false);
  });
});
