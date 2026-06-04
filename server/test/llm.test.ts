import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APIError } from '@anthropic-ai/sdk';

// Unit-tests the provider adapter in lib/llm: which backend runs, and how each
// one's success/failure is normalised. The Anthropic SDK and global fetch are
// mocked so this is fast and offline. lib/llm reads config/env (via anthropic.js)
// at load, so each case sets process.env and dynamically imports a fresh module.

const BASE_ENV = {
  BETTER_AUTH_SECRET: 'test-secret',
  BETTER_AUTH_URL: 'http://localhost:3000',
  CLIENT_URL: 'http://localhost:5173',
};

const createMock = vi.fn();

// Keep the real error classes + asAiError mapping; only swap the network client.
vi.mock('../src/lib/anthropic', async () => {
  const actual =
    await vi.importActual<typeof import('../src/lib/anthropic')>(
      '../src/lib/anthropic',
    );
  return { ...actual, getAnthropic: () => ({ messages: { create: createMock } }) };
});

const ENV_KEYS = [
  'NODE_ENV',
  'AI_PROVIDER',
  'ANTHROPIC_API_KEY',
  'GEMINI_API_KEY',
  'AI_CHAT_MODEL',
] as const;
const saved: Record<string, string | undefined> = {};
const realFetch = globalThis.fetch;

async function loadLlm(overrides: Record<string, string | undefined> = {}) {
  vi.resetModules();
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, BASE_ENV, overrides);
  return import('../src/lib/llm');
}

beforeEach(() => {
  for (const k of [...ENV_KEYS, ...Object.keys(BASE_ENV)]) saved[k] = process.env[k];
  createMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  globalThis.fetch = realFetch;
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('chatComplete — anthropic provider (default)', () => {
  it('concatenates text content blocks and trims', async () => {
    createMock.mockResolvedValue({
      content: [
        { type: 'text', text: '  25 days' },
        { type: 'tool_use' },
        { type: 'text', text: ' of leave.  ' },
      ],
    });
    const { chatComplete } = await loadLlm();

    const answer = await chatComplete({ system: 'S', user: 'U' });

    expect(answer).toBe('25 days of leave.');
    expect(createMock).toHaveBeenCalledOnce();
  });

  it('maps an Anthropic API rejection to AiRequestFailedError (502)', async () => {
    createMock.mockRejectedValue(
      new APIError(
        400,
        { type: 'error', error: { type: 'invalid_request_error' } },
        'Your credit balance is too low to access the Anthropic API.',
        undefined,
      ),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { chatComplete } = await loadLlm();

    await expect(chatComplete({ system: 'S', user: 'U' })).rejects.toMatchObject({
      statusCode: 502,
      body: { error: 'AI_REQUEST_FAILED' },
    });
  });
});

describe('chatComplete — gemini provider', () => {
  const GEMINI_ENV = {
    AI_PROVIDER: 'gemini',
    GEMINI_API_KEY: 'test-gemini-key',
    AI_CHAT_MODEL: 'gemini-2.5-flash',
  };

  it('posts system+user to the OpenAI-compatible endpoint and returns the content', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '  You get 25 days.  ' } }],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { chatComplete } = await loadLlm(GEMINI_ENV);

    const answer = await chatComplete({ system: 'Rules', user: 'Question' });

    expect(answer).toBe('You get 25 days.');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/v1beta/openai/chat/completions');
    expect((init.headers as Record<string, string>).authorization).toBe(
      'Bearer test-gemini-key',
    );
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe('gemini-2.5-flash');
    expect(body.messages).toEqual([
      { role: 'system', content: 'Rules' },
      { role: 'user', content: 'Question' },
    ]);
  });

  it('throws AiUnavailableError (503) when the Gemini key is missing', async () => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
    const { chatComplete } = await loadLlm({
      AI_PROVIDER: 'gemini',
      AI_CHAT_MODEL: 'gemini-2.5-flash',
    });

    await expect(chatComplete({ system: 'S', user: 'U' })).rejects.toMatchObject({
      statusCode: 503,
      body: { error: 'AI_UNAVAILABLE' },
    });
  });

  it('maps a non-2xx response to AiRequestFailedError (502)', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => 'rate limit exceeded',
    }) as unknown as typeof fetch;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { chatComplete } = await loadLlm(GEMINI_ENV);

    await expect(chatComplete({ system: 'S', user: 'U' })).rejects.toMatchObject({
      statusCode: 502,
      body: { error: 'AI_REQUEST_FAILED' },
    });
  });

  it('maps a network failure to AiRequestFailedError (502)', async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error('ECONNREFUSED')) as unknown as typeof fetch;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { chatComplete } = await loadLlm(GEMINI_ENV);

    await expect(chatComplete({ system: 'S', user: 'U' })).rejects.toMatchObject({
      statusCode: 502,
      body: { error: 'AI_REQUEST_FAILED' },
    });
  });
});
