import { env } from '../config/env.js';
import {
  AiRequestFailedError,
  AiUnavailableError,
  asAiError,
  getAnthropic,
} from './anthropic.js';

/**
 * Provider-agnostic chat completion for the RAG bot.
 *
 * The chat service builds the prompt and calls {@link chatComplete}; this module
 * owns *which* LLM runs it and how that provider's failures map onto our HTTP
 * errors. Swapping backends is therefore a single env flip (AI_PROVIDER) with no
 * change to the service. Returns the answer text (possibly empty — the caller
 * decides what an empty answer means).
 *
 * Error contract (identical across providers):
 *  - missing key for the selected provider → {@link AiUnavailableError} (503)
 *  - provider rejected the request / network failure → {@link AiRequestFailedError}
 *    (502), with the real reason logged server-side and never sent to the client.
 */
export interface ChatCompletionRequest {
  /** System prompt — the hard rules (answer only from excerpts, no citations). */
  system: string;
  /** The single user turn: policy excerpts + the employee's question. */
  user: string;
}

export async function chatComplete(
  req: ChatCompletionRequest,
): Promise<string> {
  if (env.AI_PROVIDER === 'gemini') return geminiComplete(req);
  return anthropicComplete(req);
}

/** Claude via the Anthropic SDK (the production default). */
async function anthropicComplete({
  system,
  user,
}: ChatCompletionRequest): Promise<string> {
  let response;
  try {
    response = await getAnthropic().messages.create({
      model: env.AI_CHAT_MODEL,
      max_tokens: env.AI_CHAT_MAX_TOKENS,
      system,
      messages: [{ role: 'user', content: user }],
    });
  } catch (err) {
    // Provider rejection (bad key, no credits, rate limit) → AI_REQUEST_FAILED;
    // a missing-key 503 or an unexpected bug passes through unchanged.
    throw asAiError(err);
  }

  // The Messages API returns content blocks; concatenate the text blocks (a
  // plain answer has exactly one) and ignore any non-text block defensively.
  return response.content
    .map((block) => (block.type === 'text' ? block.text : ''))
    .join('')
    .trim();
}

// Google's OpenAI-compatible surface — lets us reuse the familiar chat-completions
// shape (system/user roles, max_tokens) without pulling in another SDK.
const GEMINI_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta/openai';

interface OpenAiChatResponse {
  choices?: { message?: { content?: string } }[];
}

/**
 * Gemini via its OpenAI-compatible /chat/completions endpoint, called with the
 * built-in fetch (Node 18+) so no extra dependency is needed. Free-tier model:
 * set AI_CHAT_MODEL=gemini-2.5-flash. Any non-2xx or network error is logged and
 * surfaced as the same opaque {@link AiRequestFailedError} the Anthropic path uses.
 */
async function geminiComplete({
  system,
  user,
}: ChatCompletionRequest): Promise<string> {
  if (!env.GEMINI_API_KEY) throw new AiUnavailableError();

  let res: Response;
  try {
    res = await fetch(`${GEMINI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.GEMINI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.AI_CHAT_MODEL,
        max_tokens: env.AI_CHAT_MAX_TOKENS,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
  } catch (err) {
    // Network-level failure (DNS, timeout, offline) — never reached the API.
    console.error('[chat] Gemini request failed', err);
    throw new AiRequestFailedError();
  }

  if (!res.ok) {
    // Read the body for the admin log; the client only ever sees the opaque 502.
    const detail = await res.text().catch(() => '');
    console.error('[chat] Gemini request failed', res.status, detail);
    throw new AiRequestFailedError();
  }

  const data = (await res.json()) as OpenAiChatResponse;
  return (data.choices?.[0]?.message?.content ?? '').trim();
}
