import { api } from '@/lib/axios';
import type { AskQuestionInput, ChatAnswer } from '@/types';

// AI Q&A Bot chat (Phase 5, Step 2). Open to every authenticated user; the
// endpoint answers from the uploaded HR policy docs only (no per-user data yet —
// that's Step 3). Stateless: each call carries a single question, no transcript.
export async function askQuestion(input: AskQuestionInput): Promise<ChatAnswer> {
  const res = await api.post<ChatAnswer>('/api/chat', input);
  return res.data;
}
