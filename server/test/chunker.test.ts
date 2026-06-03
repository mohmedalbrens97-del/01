import { describe, it, expect } from 'vitest';
import { chunkText } from '../src/lib/chunker';

// chunkText is the pure front of the ingestion pipeline (extract → CHUNK →
// embed → store). The window/overlap constants are internal, so these assert
// the observable contract: no empty/whitespace-only chunks, neighbors overlap,
// and every source word survives into at least one chunk.

const CHUNK_WORDS = 200;
const CHUNK_OVERLAP = 40;

// Build a string of N distinct, position-encoding words so we can reason about
// which words landed in which chunk.
function words(n: number): string {
  return Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
}

describe('chunkText', () => {
  it('returns nothing for empty or whitespace-only input', () => {
    expect(chunkText('')).toEqual([]);
    expect(chunkText('   \n\t  ')).toEqual([]);
  });

  it('keeps short text as a single chunk', () => {
    const chunks = chunkText(words(50));
    expect(chunks).toHaveLength(1);
    expect(chunks[0].split(' ')).toHaveLength(50);
  });

  it('collapses runs of whitespace and drops layout noise', () => {
    expect(chunkText('hello\n\n\n   world\t\tagain')).toEqual([
      'hello world again',
    ]);
  });

  it('does not exceed the window size per chunk', () => {
    for (const chunk of chunkText(words(1000))) {
      expect(chunk.split(' ').length).toBeLessThanOrEqual(CHUNK_WORDS);
    }
  });

  it('overlaps consecutive chunks so boundary facts are not split', () => {
    const chunks = chunkText(words(CHUNK_WORDS * 2));
    expect(chunks.length).toBeGreaterThan(1);

    const first = chunks[0].split(' ');
    const second = chunks[1].split(' ');
    // The tail of chunk 0 and the head of chunk 1 share CHUNK_OVERLAP words.
    expect(first.slice(-CHUNK_OVERLAP)).toEqual(second.slice(0, CHUNK_OVERLAP));
  });

  it('covers every source word across the chunk set', () => {
    const total = 530;
    const seen = new Set(chunkText(words(total)).flatMap((c) => c.split(' ')));
    for (let i = 0; i < total; i++) {
      expect(seen.has(`w${i}`)).toBe(true);
    }
  });

  it('does not emit a redundant tail chunk when text ends on a boundary', () => {
    // Exactly one step past the first window: the second window reaches the end,
    // so there must be no empty third chunk.
    const chunks = chunkText(words(CHUNK_WORDS + (CHUNK_WORDS - CHUNK_OVERLAP)));
    expect(chunks).toHaveLength(2);
    expect(chunks.every((c) => c.length > 0)).toBe(true);
  });
});
