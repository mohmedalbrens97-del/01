import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { uploadPolicyPdf } from '../middleware/policy-upload.js';
import {
  listPolicyDocumentsHandler,
  uploadPolicyDocumentHandler,
  deletePolicyDocumentHandler,
} from '../controllers/policy-documents.controller.js';

export const policyDocumentsRouter = Router();

// Policy-doc management is Admin-only across the board (the Q&A chat that reads
// these docs is a separate, employee-facing surface in Step 2). RBAC is enforced
// server-side here; a client-side role check is never trusted. The upload route
// runs auth + role BEFORE multer, so an unauthorized request never writes a file.
policyDocumentsRouter.get(
  '/',
  requireAuth,
  requireRole('admin'),
  listPolicyDocumentsHandler,
);
policyDocumentsRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  uploadPolicyPdf,
  uploadPolicyDocumentHandler,
);
policyDocumentsRouter.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  deletePolicyDocumentHandler,
);
