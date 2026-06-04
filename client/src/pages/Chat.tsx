import { useEffect, useRef } from 'react';
import { useChatPage } from '@/hooks/useChatPage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ChatRole, type ChatMessage } from '@/types';
import { cn } from '@/lib/utils';

// A few starter prompts shown on the empty transcript, so a first-time user has
// something concrete to click-or-type rather than a blank box.
const EXAMPLE_QUESTIONS = [
  'How many annual leave days do I get?',
  'What is the sick-leave policy?',
  'How do I request time off?',
];

// One transcript turn. User turns sit right in a solid teal bubble; assistant
// turns sit left in a bordered surface, tinted to the destructive colour when
// the turn is an error stand-in.
function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === ChatRole.User;
  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm',
          isUser
            ? 'bg-teal-500 text-white'
            : message.isError
              ? 'border border-destructive/30 bg-destructive/10 text-destructive'
              : 'border border-teal-500/20 bg-background text-foreground',
        )}
      >
        {message.content}
      </div>
    </div>
  );
}

// Animated "thinking" placeholder shown in the assistant slot while a request is
// in flight. Three pulsing dots, matching the assistant bubble shape.
function ThinkingBubble() {
  return (
    <div className="flex justify-start" role="status" aria-label="Thinking">
      <div className="flex items-center gap-1 rounded-2xl border border-teal-500/20 bg-background px-4 py-3">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 animate-bounce rounded-full bg-teal-500/60"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function Chat() {
  const vm = useChatPage();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the latest turn in view as the transcript grows or the thinking bubble
  // appears/disappears.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [vm.messages, vm.isSending]);

  const isEmpty = vm.messages.length === 0 && !vm.isSending;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">HR Assistant</h1>
        <p className="muted-text">
          Ask about company HR policies. Answers come from the documents HR has
          uploaded.
        </p>
      </div>

      <Card className="flex h-[60vh] flex-col gap-0 overflow-hidden py-0">
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
          {isEmpty ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <p className="muted-text">
                Ask a question to get started. For example:
              </p>
              <ul className="space-y-1.5">
                {EXAMPLE_QUESTIONS.map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => vm.askExample(q)}
                      disabled={vm.isSending}
                      className="rounded-md px-2 py-1 text-sm text-teal-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
                    >
                      “{q}”
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              {vm.messages.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
              {vm.isSending && <ThinkingBubble />}
            </>
          )}
        </div>

        <form
          onSubmit={vm.onSubmit}
          className="flex items-start gap-2 border-t border-teal-500/20 p-3"
          noValidate
        >
          <div className="flex-1">
            <Input
              autoComplete="off"
              aria-label="Your question"
              aria-invalid={!!vm.errors.question}
              placeholder="Ask about leave, policies, benefits…"
              className="bg-white"
              {...vm.register('question')}
            />
            {vm.errors.question && (
              <p className="form-error mt-1">{vm.errors.question.message}</p>
            )}
          </div>
          <Button type="submit" disabled={vm.isSending}>
            {vm.isSending ? 'Sending…' : 'Send'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
