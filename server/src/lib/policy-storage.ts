import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';

/**
 * Absolute on-disk location for uploaded policy PDFs.
 *
 * Resolved once from the configured (relative) dir against the server's working
 * directory. The folder is git-ignored (see `.gitignore` → `uploads/`) and is
 * never exposed statically — this is a JSON API with no static webroot — so the
 * files sit outside anything reachable by a client. On-disk names are random
 * (see policy-upload middleware); the original filename lives only in the DB as
 * display metadata, so a malicious upload name can never drive a path here.
 */
export const POLICY_UPLOAD_DIR = path.resolve(
  process.cwd(),
  env.POLICY_UPLOAD_DIR,
);

/** Resolve the absolute path of a stored file from its (random) stored name. */
export function policyFilePath(storedName: string): string {
  return path.join(POLICY_UPLOAD_DIR, storedName);
}

/**
 * Create the upload dir up front (idempotent) so the first upload doesn't race
 * on mkdir. Called once at server startup.
 */
export function ensurePolicyUploadDir(): void {
  fs.mkdirSync(POLICY_UPLOAD_DIR, { recursive: true });
}
