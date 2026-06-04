import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import { useAskQuestion } from '@/hooks/useChat';
import { chatQuestionField } from '@/lib/validation';
import {
  getErrorCode,
  isNetworkError,
  NETWORK_ERROR_MESSAGE,
} from '@/lib/api-error';
import { ChatRole, type ChatMessage } from '@/types';

const chatFormSchema = z.object({ question: chatQuestionField });
type ChatFormValues = z.infer<typeof chatFormSchema>;

// Assistant bubble text for the error cases the page can distinguish: the server
// has no Anthropic key (503 AI_UNAVAILABLE), the provider rejected the call —
// bad key, no credits, rate limit (502 AI_REQUEST_FAILED), or the request never
// landed (network). Anything else gets the generic line.
const AI_UNAVAILABLE_MESSAGE =
  'The assistant is not available right now. Please try again later.';
const AI_REQUEST_FAILED_MESSAGE =
  'The assistant is temporarily unavailable. Please try again later, or contact your administrator if it persists.';
const GENERIC_ERROR_MESSAGE =
  'Sorry, something went wrong answering that. Please try again.';

function errorMessageFor(err: unknown): string {
  if (isNetworkError(err)) return NETWORK_ERROR_MESSAGE;
  const code = getErrorCode(err);
  if (code === 'AI_UNAVAILABLE') return AI_UNAVAILABLE_MESSAGE;
  if (code === 'AI_REQUEST_FAILED') return AI_REQUEST_FAILED_MESSAGE;
  return GENERIC_ERROR_MESSAGE;
}

export interface ChatPageViewModel {
  messages: ChatMessage[];
  register: UseFormRegister<ChatFormValues>;
  errors: FieldErrors<ChatFormValues>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  askExample: (question: string) => void;
  isSending: boolean;
}

// Controller for the AI Q&A chat page. Owns the local transcript and the input
// form; each submit appends the user's turn, fires the (stateless) ask request,
// and appends the assistant's answer — or an error bubble — when it resolves.
// The server keeps no history, so the transcript is display-only state here.
export function useChatPage(): ChatPageViewModel {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const askMutation = useAskQuestion();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChatFormValues>({
    resolver: zodResolver(chatFormSchema),
    defaultValues: { question: '' },
  });

  const append = (message: ChatMessage) =>
    setMessages((prev) => [...prev, message]);

  // Shared send path for both the form submit and a clicked example. Appends the
  // user turn, clears the input, and fires the (stateless) ask request, appending
  // the assistant's answer — or an error bubble — when it resolves.
  const sendQuestion = (question: string) => {
    append({ id: crypto.randomUUID(), role: ChatRole.User, content: question });
    reset({ question: '' });

    askMutation.mutate(
      { question },
      {
        onSuccess: (data) =>
          append({
            id: crypto.randomUUID(),
            role: ChatRole.Assistant,
            content: data.answer,
          }),
        onError: (err) =>
          append({
            id: crypto.randomUUID(),
            role: ChatRole.Assistant,
            content: errorMessageFor(err),
            isError: true,
          }),
      },
    );
  };

  const onSubmit = handleSubmit((values) => sendQuestion(values.question.trim()));

  // Clicking a starter example sends it straight through — the examples are
  // known-valid, so they skip the form/validation path. Ignored mid-request so a
  // double-click can't stack two questions.
  const askExample = (question: string) => {
    if (askMutation.isPending) return;
    sendQuestion(question);
  };

  return {
    messages,
    register,
    errors,
    onSubmit,
    askExample,
    isSending: askMutation.isPending,
  };
}
