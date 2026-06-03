import type { Request, Response } from 'express';
import {
  listPolicyDocuments,
  createPolicyDocument,
  deletePolicyDocument,
} from '../services/policy-documents.service.js';
import { ValidationError } from '../http/errors.js';

// Express types a route param as string | string[]; our routes only ever bind a
// single :id, so collapse to the first value (same helper as the other modules).
function idParam(req: Request): string {
  const { id } = req.params;
  return Array.isArray(id) ? id[0] : id;
}

// GET /api/policy-documents — admin only (route-guarded). Lists every doc with
// its ingestion status so the upload page can show progress.
export async function listPolicyDocumentsHandler(_req: Request, res: Response) {
  res.json(await listPolicyDocuments());
}

// POST /api/policy-documents — admin only. The PDF is parsed/validated by the
// upload middleware (multer) which runs first and populates req.file.
export async function uploadPolicyDocumentHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new ValidationError({ file: ['A PDF file is required.'] });
  }
  // requireAuth guarantees req.user is set before this handler runs.
  const dto = await createPolicyDocument(req.file, req.user!.id);
  res.status(201).json(dto);
}

// DELETE /api/policy-documents/:id — admin only. Removes the doc, its chunks
// (cascade), and the on-disk file.
export async function deletePolicyDocumentHandler(req: Request, res: Response) {
  await deletePolicyDocument(idParam(req));
  res.status(204).end();
}
