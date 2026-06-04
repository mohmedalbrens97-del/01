import { describe, it, expect } from 'vitest';
import { askQuestionSchema } from '../src/validation/chat.schema';

// Locks the input contract for the employee-facing Q&A chat: a question is
// required and bounded, surrounding whitespace is trimmed, and unknown keys are
// rejected (strict) so a client can't smuggle extra fields into the request.
describe('askQuestionSchema', () => {
  it('accepts a normal question and trims it', () => {
    const parsed = askQuestionSchema.safeParse({
      question: '  How many annual leave days do I get?  ',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.question).toBe('How many annual leave days do I get?');
    }
  });

  it('rejects an empty or whitespace-only question', () => {
    expect(askQuestionSchema.safeParse({ question: '' }).success).toBe(false);
    expect(askQuestionSchema.safeParse({ question: '   ' }).success).toBe(false);
  });

  it('rejects an over-long question', () => {
    expect(
      askQuestionSchema.safeParse({ question: 'a'.repeat(1001) }).success,
    ).toBe(false);
  });

  it('rejects a missing question and unknown keys (strict)', () => {
    expect(askQuestionSchema.safeParse({}).success).toBe(false);
    expect(
      askQuestionSchema.safeParse({ question: 'Hi', role: 'admin' }).success,
    ).toBe(false);
  });
});
