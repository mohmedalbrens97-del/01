import { useMutation } from '@tanstack/react-query';
import { askQuestion } from '@/api/chat';

// Ask the AI Q&A bot a single policy question. No query cache to touch — the
// chat is stateless on the server and the transcript lives in component state
// (useChatPage) — so this is a bare mutation with no onSuccess invalidation.
export function useAskQuestion() {
  return useMutation({ mutationFn: askQuestion });
}
