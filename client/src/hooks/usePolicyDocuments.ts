import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listPolicyDocuments,
  uploadPolicyDocument,
  deletePolicyDocument,
} from '@/api/policyDocuments';
import { DocStatus, type PolicyDocument } from '@/types';

const KEY = ['policyDocuments'];

// List of uploaded policy docs. Polls while any document is still ingesting so
// its status flips to ready/failed without a manual refresh, then stops once
// everything has settled (ingestion runs in the background on the server).
export function usePolicyDocumentList() {
  return useQuery({
    queryKey: KEY,
    queryFn: listPolicyDocuments,
    refetchInterval: (query) =>
      query.state.data?.some((d) => d.status === DocStatus.Processing)
        ? 2000
        : false,
  });
}

export function useUploadPolicyDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadPolicyDocument(file),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeletePolicyDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: PolicyDocument['id']) => deletePolicyDocument(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
