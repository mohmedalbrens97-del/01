import { z } from 'zod';

// AI Q&A Bot (Phase 5, Step 2) — RAG chat request. A single free-text question
// the employee asks against the uploaded HR policy docs. Mirrors the client
// chat input schema in client/src/lib/validation.ts.
export const askQuestionSchema = z
  .object({
    // Trimmed and bounded: a question is short, and an unbounded body would be
    // embedded + sent to Claude, so cap it to keep cost/latency predictable and
    // reject empty/whitespace-only input early.
    question: z
      .string()
      .trim()
      .min(1, 'Enter a question')
      .max(1000, 'Question is too long'),
  })
  .strict();

export type AskQuestionInput = z.infer<typeof askQuestionSchema>;
