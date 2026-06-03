import { useState } from 'react';
import {
  usePolicyDocumentList,
  useUploadPolicyDocument,
  useDeletePolicyDocument,
} from '@/hooks/usePolicyDocuments';
import { policyPdfFile } from '@/lib/validation';
import { getErrorStatus } from '@/lib/api-error';
import type { PolicyDocument } from '@/types';

// Controller for the Policy Documents admin page. Owns file selection +
// client-side validation, the upload action, and delete. The page renders the
// upload form and the document table from what's returned.
export function usePolicyDocsPage() {
  const list = usePolicyDocumentList();
  const uploadMutation = useUploadPolicyDocument();
  const deleteMutation = useDeletePolicyDocument();

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Bumped to remount the <input type="file"> so its selection clears after a
  // successful upload (a file input's value can't be set programmatically).
  const [inputKey, setInputKey] = useState(0);

  const selectFile = (next: File | null) => {
    setUploadError(null);
    if (!next) {
      setFile(null);
      setFileError(null);
      return;
    }
    const parsed = policyPdfFile.safeParse(next);
    if (!parsed.success) {
      setFile(null);
      setFileError(parsed.error.issues[0]?.message ?? 'Invalid file');
      return;
    }
    setFile(next);
    setFileError(null);
  };

  const upload = () => {
    if (!file) return;
    setUploadError(null);
    uploadMutation.mutate(file, {
      onSuccess: () => {
        setFile(null);
        setInputKey((k) => k + 1);
      },
      onError: (err) => {
        // The server re-validates the file; a 400 means it was rejected there.
        setUploadError(
          getErrorStatus(err) === 400
            ? 'That file was rejected. Make sure it is a PDF within the size limit.'
            : 'Upload failed. Please try again.',
        );
      },
    });
  };

  const remove = (doc: PolicyDocument) => {
    const ok = window.confirm(
      `Delete "${doc.filename}"? The assistant will no longer answer from it.`,
    );
    if (ok) deleteMutation.mutate(doc.id);
  };

  return {
    documents: list.data ?? [],
    isPending: list.isPending,
    isError: list.isError,
    error: list.error,
    file,
    fileError,
    uploadError,
    inputKey,
    isUploading: uploadMutation.isPending,
    deletingId: deleteMutation.isPending ? deleteMutation.variables : null,
    selectFile,
    upload,
    remove,
  };
}
