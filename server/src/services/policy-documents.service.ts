import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { policyFilePath } from '../lib/policy-storage.js';
import { extractPdfText } from '../lib/pdf-text.js';
import { chunkText } from '../lib/chunker.js';
import { embedPassages } from '../lib/embeddings.js';
import {
  toPolicyDocumentDTO,
  type PolicyDocumentDTO,
} from '../lib/policy-document-dto.js';
import { NotFoundError } from '../http/errors.js';

// Keep the display filename bounded; it's untrusted client input and only ever
// rendered (never used as a path — the on-disk name is random).
const MAX_FILENAME_LENGTH = 255;

/** List all uploaded policy documents, newest first (Admin-only at the route). */
export async function listPolicyDocuments(): Promise<PolicyDocumentDTO[]> {
  const rows = await prisma.policyDocument.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return rows.map(toPolicyDocumentDTO);
}

/**
 * Record an uploaded PDF and kick off ingestion in the background.
 *
 * The row is created `processing` and returned immediately so the upload request
 * responds without waiting on PDF parsing + embedding (which can take seconds,
 * and the model warm-up much longer on first use). The admin UI polls the list
 * to watch the status move to `ready` (or `failed`). Ingestion failures are
 * recorded on the row, never thrown back to this caller.
 */
export async function createPolicyDocument(
  file: Express.Multer.File,
  uploadedById: string,
): Promise<PolicyDocumentDTO> {
  const doc = await prisma.policyDocument.create({
    data: {
      filename: file.originalname.slice(0, MAX_FILENAME_LENGTH),
      storedName: file.filename,
      sizeBytes: file.size,
      status: 'processing',
      uploadedById,
    },
  });

  void ingestDocument(doc.id).catch((err) => {
    // ingestDocument records its own failures on the row; this only guards
    // against an unexpected throw so the process never sees an unhandled reject.
    console.error('[policy-ingest] unexpected error', err);
  });

  return toPolicyDocumentDTO(doc);
}

/**
 * Run the extract → chunk → embed → store pipeline for one document and update
 * its status. Safe to await directly (used by tests) or fire-and-forget (used by
 * the upload path). Never throws: any failure is written to the row's `status` /
 * `error` so the admin can see what went wrong.
 */
export async function ingestDocument(documentId: string): Promise<void> {
  const doc = await prisma.policyDocument.findUnique({
    where: { id: documentId },
  });
  if (!doc) return;

  try {
    const buffer = await fs.readFile(policyFilePath(doc.storedName));
    const text = await extractPdfText(buffer);
    const chunks = chunkText(text);
    if (chunks.length === 0) {
      throw new Error('No extractable text found in the PDF.');
    }

    const embeddings = await embedPassages(chunks);
    await storeChunks(documentId, chunks, embeddings);

    await prisma.policyDocument.update({
      where: { id: documentId },
      data: { status: 'ready', chunkCount: chunks.length, error: null },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Ingestion failed unexpectedly.';
    // Best-effort status write — if even this fails (e.g. row deleted mid-run),
    // there's nothing left to record against.
    await prisma.policyDocument
      .update({
        where: { id: documentId },
        data: { status: 'failed', error: message },
      })
      .catch(() => {});
  }
}

/**
 * Delete a document and its file. Chunks cascade via the FK; the on-disk file is
 * unlinked best-effort (the row is already gone, so a stray file is harmless).
 */
export async function deletePolicyDocument(id: string): Promise<void> {
  const doc = await prisma.policyDocument.findUnique({ where: { id } });
  if (!doc) throw new NotFoundError('Policy document not found.');

  await prisma.policyDocument.delete({ where: { id } });
  await fs.unlink(policyFilePath(doc.storedName)).catch(() => {});
}

/**
 * Insert embedded chunks for a document. The `embedding` column is a pgvector
 * type Prisma can't model, so chunks go in via raw SQL: each vector is bound as
 * a parameter and cast to `vector`. One multi-row INSERT keeps it a single round
 * trip; chunk counts per document are small enough to stay well under Postgres's
 * bind-parameter limit.
 */
async function storeChunks(
  documentId: string,
  chunks: string[],
  embeddings: number[][],
): Promise<void> {
  const rows = chunks.map(
    (content, i) =>
      Prisma.sql`(${randomUUID()}, ${documentId}, ${i}, ${content}, ${toVectorLiteral(
        embeddings[i],
      )}::vector, now())`,
  );

  await prisma.$executeRaw`
    INSERT INTO policy_chunks (id, "documentId", "chunkIndex", content, embedding, "createdAt")
    VALUES ${Prisma.join(rows)}
  `;
}

/** Format a number[] as a pgvector literal: `[0.1,0.2,...]`. */
function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(',')}]`;
}
