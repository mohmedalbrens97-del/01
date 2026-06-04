import Anthropic, { APIError } from '@anthropic-ai/sdk';
import { env } from '../config/env.js';
import { AppError } from '../http/errors.js';

/**
 * 503 — the AI assistant can't run because no Anthropic key is configured.
 * Optional in dev/test (see config/env.ts), so a misconfigured local server
 * fails loudly here at first use rather than deep inside the SDK. Production is
 * guarded at startup by the env superRefine, so this can only surface in dev.
 */
export class AiUnavailableError extends AppError {
  readonly statusCode = 503;
  readonly body = {
    error: 'AI_UNAVAILABLE',
    message: 'The AI assistant is not configured.',
  };

  constructor() {
    super('AI_UNAVAILABLE');
  }
}

/**
 * 502 — the Anthropic API itself rejected the request (invalid key, exhausted
 * credits/quota, or rate limit). Distinct from a *missing* key
 * ({@link AiUnavailableError}, 503) and from our own bugs (generic 500): the
 * upstream provider is the thing that failed. The client renders a single
 * "temporarily unavailable" line for all of these; the real provider reason is
 * logged server-side (see {@link asAiError}) and never sent to the employee.
 */
export class AiRequestFailedError extends AppError {
  readonly statusCode = 502;
  readonly body = {
    error: 'AI_REQUEST_FAILED',
    message:
      'The AI assistant is temporarily unavailable. Please try again later or contact your administrator.',
  };

  constructor() {
    super('AI_REQUEST_FAILED');
  }
}

/**
 * Map an error thrown while calling the Anthropic SDK to the error to rethrow.
 *
 * An SDK {@link APIError} (the provider returned a non-2xx — bad key, no credits,
 * rate limit) becomes an {@link AiRequestFailedError} after logging the real
 * status + message for the admin. Anything else is passed through unchanged: our
 * own {@link AiUnavailableError} keeps its 503, and an unexpected bug stays a
 * generic 500 — neither should be masked as a provider failure.
 */
export function asAiError(err: unknown): unknown {
  if (err instanceof APIError) {
    console.error('[chat] Anthropic request failed', err.status, err.message);
    return new AiRequestFailedError();
  }
  return err;
}

// Lazily constructed so importing this module never requires a key (tests, dev,
// and the production startup guard all stay happy). Cached after first build.
let client: Anthropic | null = null;

/**
 * The shared Anthropic client. Throws {@link AiUnavailableError} if the key is
 * missing so callers never hand an unauthenticated client to the SDK. The SDK
 * picks up the key from the constructor arg (we pass it explicitly rather than
 * relying on the ambient env var, since env.ts is our single source of truth).
 */
export function getAnthropic(): Anthropic {
  if (!env.ANTHROPIC_API_KEY) throw new AiUnavailableError();
  client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return client;
}
