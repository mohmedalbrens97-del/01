import { useState } from 'react';
import { useApprovalQueue, useDecideLeave } from '@/hooks/useLeaves';
import { leaveDecisionNoteField } from '@/lib/validation';
import type { LeaveApproval } from '@/types';

const PAGE_SIZE = 20;

// Controller for the Approval Queue page. Owns pagination, the queue query, and
// the decide actions. Approve is one click; reject opens an inline required-
// reason panel (state tracked here) that must validate before it submits. The
// page renders the table from `rows` (TanStack Table setup stays in the page).
export function useApprovals() {
  const [page, setPage] = useState(1);

  const { data, isPending, isError, error } = useApprovalQueue({
    page,
    pageSize: PAGE_SIZE,
  });
  const decide = useDecideLeave();

  // Which row's reject panel is open, plus its note + validation error.
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows: LeaveApproval[] = data?.data ?? [];

  function resetReject() {
    setRejectingId(null);
    setRejectNote('');
    setRejectError(null);
  }

  function approve(id: string) {
    // Closing any open reject panel keeps the row in a single action mode.
    resetReject();
    decide.mutate({ id, input: { decision: 'approved' } });
  }

  function openReject(id: string) {
    setRejectingId(id);
    setRejectNote('');
    setRejectError(null);
  }

  function confirmReject() {
    if (rejectingId === null) return;
    const parsed = leaveDecisionNoteField.safeParse(rejectNote);
    if (!parsed.success) {
      setRejectError(parsed.error.issues[0]?.message ?? 'A reason is required');
      return;
    }
    decide.mutate(
      { id: rejectingId, input: { decision: 'rejected', note: parsed.data } },
      { onSuccess: resetReject },
    );
  }

  return {
    rows,
    isPending,
    isError,
    error,
    page,
    pageCount,
    total,
    goPrev: () => setPage((p) => Math.max(1, p - 1)),
    goNext: () => setPage((p) => p + 1),
    canPrev: page > 1 && !isPending,
    canNext: page < pageCount && !isPending,
    approve,
    // The id currently being submitted, so only its row's buttons disable/spin.
    decidingId: decide.isPending ? (decide.variables?.id ?? null) : null,
    // Surfaces a failed decision (e.g. 409 already-decided, 403 not yours).
    decideError: decide.isError ? decide.error : null,
    // Inline reject-panel state + actions.
    rejectingId,
    rejectNote,
    setRejectNote,
    rejectError,
    openReject,
    cancelReject: resetReject,
    confirmReject,
  };
}
