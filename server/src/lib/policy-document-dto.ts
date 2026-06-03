import type { PolicyDocument } from '@prisma/client';

/**
 * Output shape for an uploaded policy document — an explicit allowlist so
 * internal fields never leak to the client. In particular `storedName` (the
 * on-disk filename) and `uploadedById` are deliberately omitted: the client has
 * no use for them and the stored name must stay server-only. Mirrors the client
 * `PolicyDocument` interface in client/src/types.ts.
 */
export interface PolicyDocumentDTO {
  id: string;
  filename: string;
  sizeBytes: number;
  status: 'processing' | 'ready' | 'failed';
  chunkCount: number;
  error: string | null;
  createdAt: string;
}

export function toPolicyDocumentDTO(row: PolicyDocument): PolicyDocumentDTO {
  return {
    id: row.id,
    filename: row.filename,
    sizeBytes: row.sizeBytes,
    status: row.status,
    chunkCount: row.chunkCount,
    error: row.error,
    createdAt: row.createdAt.toISOString(),
  };
}
