import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Exercises the RAG orchestration in chat.service: embed → retrieve → generate.
// The three heavy/external seams (local embedding model, pgvector retrieval, and
// the LLM provider behind lib/llm) are mocked so this is a fast, deterministic
// unit test of the glue and the no-context guarantee. Provider selection and
// provider error-mapping are tested separately in llm.test.ts. The service reads
// config/env at module load, so we set process.env and dynamically import fresh.

const BASE_ENV = {
  BETTER_AUTH_SECRET: 'test-secret',
  BETTER_AUTH_URL: 'http://localhost:3000',
  CLIENT_URL: 'http://localhost:5173',
};

const embedQueryMock = vi.fn();
const retrieveMock = vi.fn();
const chatCompleteMock = vi.fn();

vi.mock('../src/lib/embeddings', () => ({
  embedQuery: embedQueryMock,
}));

vi.mock('../src/lib/policy-retrieval', () => ({
  retrievePolicyChunks: retrieveMock,
}));

// The service calls chatComplete({ system, user }) and treats the returned string
// as the answer — it no longer knows which provider ran or how its errors map.
vi.mock('../src/lib/llm', () => ({
  chatComplete: chatCompleteMock,
}));

const ENV_KEYS = ['NODE_ENV', 'ANTHROPIC_API_KEY', 'AI_RETRIEVAL_TOP_K'] as const;
const saved: Record<string, string | undefined> = {};

async function loadService(overrides: Record<string, string | undefined> = {}) {
  vi.resetModules();
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, BASE_ENV, overrides);
  return import('../src/services/chat.service');
}

beforeEach(() => {
  for (const k of [...ENV_KEYS, ...Object.keys(BASE_ENV)]) saved[k] = process.env[k];
  embedQueryMock.mockReset();
  retrieveMock.mockReset();
  chatCompleteMock.mockReset();
  embedQueryMock.mockResolvedValue([0.1, 0.2, 0.3]);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('answerPolicyQuestion', () => {
  it('returns the not-covered message WITHOUT calling the LLM when retrieval is empty', async () => {
    retrieveMock.mockResolvedValue([]);
    const svc = await loadService();

    const result = await svc.answerPolicyQuestion({ question: 'Anything?' });

    expect(result.answer).toMatch(/couldn't find/i);
    expect(chatCompleteMock).not.toHaveBeenCalled();
  });

  it('embeds the question and retrieves the configured top-K', async () => {
    retrieveMock.mockResolvedValue([{ content: 'Annual leave is 25 days.' }]);
    chatCompleteMock.mockResolvedValue('You get 25 days.');
    const svc = await loadService({ AI_RETRIEVAL_TOP_K: '7' });

    await svc.answerPolicyQuestion({ question: 'How much annual leave?' });

    expect(embedQueryMock).toHaveBeenCalledWith('How much annual leave?');
    expect(retrieveMock).toHaveBeenCalledWith([0.1, 0.2, 0.3], 7);
  });

  it('builds the prompt from retrieved chunks and returns the model’s text', async () => {
    retrieveMock.mockResolvedValue([
      { content: 'Annual leave is 25 days.' },
      { content: 'Sick leave is separate.' },
    ]);
    chatCompleteMock.mockResolvedValue('You get 25 days of annual leave.');
    const svc = await loadService();

    const result = await svc.answerPolicyQuestion({
      question: 'How much annual leave do I get?',
    });

    expect(result.answer).toBe('You get 25 days of annual leave.');
    const arg = chatCompleteMock.mock.calls[0][0] as {
      system: string;
      user: string;
    };
    // The excerpts and the question both reach the model...
    expect(arg.user).toContain('Annual leave is 25 days.');
    expect(arg.user).toContain('Sick leave is separate.');
    expect(arg.user).toContain('How much annual leave do I get?');
    // ...and the system prompt enforces the no-fallback / no-citation rules.
    expect(arg.system).toMatch(/only/i);
  });

  it('propagates the provider failure mapped by lib/llm', async () => {
    retrieveMock.mockResolvedValue([{ content: 'Some policy.' }]);
    const svc = await loadService();
    // lib/llm converts a provider rejection (bad key, no credits, rate limit)
    // into AiRequestFailedError; the service must surface it unchanged. Imported
    // after loadService so reading config/env (on import) sees the test env.
    const { AiRequestFailedError } = await import('../src/lib/anthropic');
    chatCompleteMock.mockRejectedValue(new AiRequestFailedError());

    await expect(
      svc.answerPolicyQuestion({ question: 'How much annual leave?' }),
    ).rejects.toMatchObject({
      statusCode: 502,
      body: { error: 'AI_REQUEST_FAILED' },
    });
  });

  it('falls back to the not-covered message when the model returns no text', async () => {
    retrieveMock.mockResolvedValue([{ content: 'Some policy.' }]);
    chatCompleteMock.mockResolvedValue('');
    const svc = await loadService();

    const result = await svc.answerPolicyQuestion({ question: 'Hmm?' });
    expect(result.answer).toMatch(/couldn't find/i);
  });
});
