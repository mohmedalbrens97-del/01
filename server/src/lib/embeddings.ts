import { pipeline, type FeatureExtractionPipeline } from '@xenova/transformers';

/**
 * Local sentence-embedding model. Runs in-process on CPU via ONNX — no API key,
 * no per-call cost (user prefers free/local). bge-small-en-v1.5 emits 384-dim
 * vectors, which is exactly the `vector(384)` column + HNSW cosine index in the
 * schema. The model is downloaded once on first use and cached on disk.
 */
const MODEL = 'Xenova/bge-small-en-v1.5';

/** Vector dimensionality emitted by {@link MODEL}; mirrors the pgvector column. */
export const EMBEDDING_DIMENSIONS = 384;

/**
 * bge models are trained to prepend this instruction to the *query* side of an
 * asymmetric search (short question ↔ long passage). Passages are embedded raw.
 * Step 2 (retrieval) uses {@link embedQuery}; ingestion uses {@link embedPassages}.
 */
const QUERY_PREFIX =
  'Represent this sentence for searching relevant passages: ';

// Load the model once and reuse it. Held as the in-flight promise so concurrent
// callers share a single load instead of racing to download the model twice.
let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;
function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = pipeline('feature-extraction', MODEL);
  }
  return extractorPromise;
}

/**
 * Embed an array of texts into mean-pooled, L2-normalized vectors. Normalizing
 * means a dot product equals cosine similarity — what the `vector_cosine_ops`
 * index and the retrieval query rely on. Returns one 384-float vector per input,
 * in the same order. An empty input yields an empty result (no model load).
 */
async function embed(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const extractor = await getExtractor();
  const output = await extractor(texts, { pooling: 'mean', normalize: true });
  return output.tolist() as number[][];
}

/** Embed policy-document passages for storage (no query prefix). */
export function embedPassages(texts: string[]): Promise<number[][]> {
  return embed(texts);
}

/** Embed a user question for retrieval (prepends the bge query instruction). */
export async function embedQuery(text: string): Promise<number[]> {
  const [vector] = await embed([QUERY_PREFIX + text]);
  return vector;
}
