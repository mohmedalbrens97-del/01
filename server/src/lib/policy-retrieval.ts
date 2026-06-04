import { prisma } from './prisma.js';

/** A retrieved policy passage. Only the text is needed to build the prompt. */
export interface RetrievedChunk {
  content: string;
}

/**
 * Cosine-nearest policy chunks for a query embedding.
 *
 * Searches `policy_chunks` joined to `policy_documents`, restricted to docs that
 * finished ingestion (`status = 'ready'`) so half-processed or failed uploads
 * never leak into an answer. Ordering is by the pgvector cosine-distance
 * operator `<=>` (smaller = more similar), which uses the HNSW
 * `vector_cosine_ops` index on the column. The query embedding is bound as a
 * parameter and cast to `vector`; the model L2-normalizes its output, so cosine
 * distance is the right metric.
 *
 * Policy documents are organization-wide reference material (not per-user), so
 * there is no per-user scoping here — that concern belongs to Step 3's live-DB
 * tool, which is strictly scoped to the authenticated employee.
 */
export async function retrievePolicyChunks(
  queryEmbedding: number[],
  topK: number,
): Promise<RetrievedChunk[]> {
  const vectorLiteral = `[${queryEmbedding.join(',')}]`;

  return prisma.$queryRaw<RetrievedChunk[]>`
    SELECT c.content
    FROM policy_chunks c
    JOIN policy_documents d ON d.id = c."documentId"
    WHERE d.status = 'ready'
    ORDER BY c.embedding <=> ${vectorLiteral}::vector
    LIMIT ${topK}
  `;
}
