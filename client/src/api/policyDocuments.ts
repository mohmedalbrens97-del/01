import { api } from '@/lib/axios';
import type { PolicyDocument } from '@/types';

// Policy documents (Phase 5). Every endpoint is Admin-only on the server; the
// client guards the route too, but the server is the real gate.
export async function listPolicyDocuments(): Promise<PolicyDocument[]> {
  const res = await api.get<PolicyDocument[]>('/api/policy-documents');
  return res.data;
}

// Upload one PDF as multipart/form-data. The shared axios instance defaults to a
// JSON content-type — which would make axios JSON-stringify the FormData — so we
// override it to multipart here. Axios then strips this placeholder in the
// browser and lets it set the real boundary.
export async function uploadPolicyDocument(file: File): Promise<PolicyDocument> {
  const form = new FormData();
  form.append('file', file);
  const res = await api.post<PolicyDocument>('/api/policy-documents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function deletePolicyDocument(id: string): Promise<void> {
  await api.delete(`/api/policy-documents/${id}`);
}
