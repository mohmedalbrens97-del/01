/**
 * Split extracted policy text into overlapping chunks for embedding.
 *
 * Word-based fixed windows keep this dependency-free (no tokenizer) while still
 * producing chunks that sit comfortably under the embedding model's context.
 * Neighboring chunks share {@link CHUNK_OVERLAP} words so a fact straddling a
 * window boundary still lands fully inside at least one chunk — important for
 * retrieval recall in Step 2.
 */

// ~200 words ≈ comfortably within bge-small's 512-token window, with headroom.
const CHUNK_WORDS = 200;
// Overlap carried between consecutive chunks.
const CHUNK_OVERLAP = 40;

export function chunkText(text: string): string[] {
  // Collapse all runs of whitespace (newlines, page-break noise, repeated
  // spaces) into single spaces so windows are sized by real words, not layout.
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const step = CHUNK_WORDS - CHUNK_OVERLAP;
  const chunks: string[] = [];
  for (let start = 0; start < words.length; start += step) {
    chunks.push(words.slice(start, start + CHUNK_WORDS).join(' '));
    // The window already reached the end — stop before emitting a tail chunk
    // that is wholly contained in the one we just pushed.
    if (start + CHUNK_WORDS >= words.length) break;
  }
  return chunks;
}
