import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { env } from '../config/env.js';
import { POLICY_UPLOAD_DIR } from '../lib/policy-storage.js';
import { ValidationError } from '../http/errors.js';

const PDF_MIME = 'application/pdf';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, POLICY_UPLOAD_DIR),
  // Never derive the on-disk name from the client-supplied filename — a crafted
  // name (e.g. "../../etc/passwd") could otherwise drive a path traversal. Use a
  // random hex name with a fixed .pdf extension; the original name is preserved
  // separately as display-only metadata on the DB row.
  filename: (_req, _file, cb) =>
    cb(null, `${randomBytes(16).toString('hex')}.pdf`),
});

const handler = multer({
  storage,
  // One PDF per request, size-capped. The cap also bounds how much disk a single
  // malicious request can consume before being rejected.
  limits: { files: 1, fileSize: env.POLICY_MAX_UPLOAD_MB * 1024 * 1024 },
  // Defense in depth: require BOTH the declared MIME and a .pdf extension. The
  // real content check is pdf-parse failing to parse a non-PDF during ingestion.
  fileFilter: (_req, file, cb) => {
    const extOk = path.extname(file.originalname).toLowerCase() === '.pdf';
    if (file.mimetype === PDF_MIME && extOk) {
      cb(null, true);
      return;
    }
    cb(new ValidationError({ file: ['Only PDF files are accepted.'] }));
  },
}).single('file');

/**
 * Multer middleware for the single policy-PDF upload field (`file`).
 *
 * Wraps multer so its own limit errors (e.g. size cap exceeded) become a 400
 * ValidationError matching the rest of the API, instead of falling through to
 * the generic 500 handler. The fileFilter already throws a ValidationError,
 * which passes straight through this wrapper to the central error handler.
 */
export function uploadPolicyPdf(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  handler(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? `File exceeds the ${env.POLICY_MAX_UPLOAD_MB} MB limit.`
          : 'Upload rejected.';
      next(new ValidationError({ file: [message] }));
      return;
    }
    next(err);
  });
}
