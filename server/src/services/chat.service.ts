import { env } from '../config/env.js';
import { chatComplete } from '../lib/llm.js';
import { embedQuery } from '../lib/embeddings.js';
import { retrievePolicyChunks } from '../lib/policy-retrieval.js';
import type { AskQuestionInput } from '../validation/chat.schema.js';

/** The bot's answer. Step 2 returns text only — no source citations (by design,
 *  see CLAUDE.md §5) and no live-DB data yet (that's Step 3). */
export interface ChatAnswer {
  answer: string;
}

// Shown verbatim when retrieval finds nothing relevant. We skip the LLM call
// entirely in that case: with no context the model could only answer from
// general knowledge, which the policy explicitly forbids.
const NO_CONTEXT_ANSWER =
  "I couldn't find anything about that in the HR policy documents.";

/**
 * System prompt for the RAG chat. Hard constraints encoded here:
 *  - answer ONLY from the supplied policy excerpts (no general HR knowledge
 *    fallback — a locked product decision in CLAUDE.md),
 *  - no source citations in the answer,
 *  - say so plainly when the excerpts don't cover the question.
 * The excerpts themselves are passed in the user turn, not here, so this string
 * stays static and benefits from prompt caching if we add it later.
 */
const SYSTEM_PROMPT = [
  'You are an HR assistant for an employee portal. Answer the employee\'s',
  'question using ONLY the policy excerpts provided in the user message.',
  '',
  'Rules:',
  '- Use only the information in the excerpts. Do not rely on outside or general',
  '  HR knowledge, and do not guess.',
  '- If the excerpts do not contain the answer, reply that the policy documents',
  "  don't cover it. Do not invent an answer.",
  '- Do not cite, quote, or mention the excerpts, documents, or sources. Just',
  '  answer in your own words.',
  '- Be concise and direct.',
].join('\n');

/**
 * Answer a policy question with retrieval-augmented generation.
 *
 * Pipeline: embed the question (local model, query-side prefix) → cosine-nearest
 * policy chunks from ready documents → ask Claude to answer using only those
 * excerpts. Returns a fixed "not covered" message without calling the LLM when
 * retrieval is empty (no docs ingested, or nothing relevant), which keeps the
 * no-fallback guarantee and avoids a pointless paid call.
 *
 * This surface is organization-wide policy only; it reads no per-user data, so
 * there's nothing here to scope to the caller. The user-scoped live-DB tool is
 * Step 3.
 */
export async function answerPolicyQuestion(
  input: AskQuestionInput,
): Promise<ChatAnswer> {
  const queryEmbedding = await embedQuery(input.question);
  const chunks = await retrievePolicyChunks(
    queryEmbedding,
    env.AI_RETRIEVAL_TOP_K,
  );

  if (chunks.length === 0) {
    return { answer: NO_CONTEXT_ANSWER };
  }

  // Number the excerpts only to delimit them for the model; the prompt forbids
  // citing them, so the numbers never surface in the answer.
  const context = chunks
    .map((chunk, i) => `[Excerpt ${i + 1}]\n${chunk.content}`)
    .join('\n\n');

  const userMessage = `Policy excerpts:\n\n${context}\n\nQuestion: ${input.question}`;

  // Generation is delegated to the configured LLM provider (Claude or Gemini —
  // see lib/llm). The adapter owns provider selection and maps any provider
  // failure to a clean 502, so the service stays provider-agnostic.
  const answer = await chatComplete({ system: SYSTEM_PROMPT, user: userMessage });

  return { answer: answer || NO_CONTEXT_ANSWER };
}
