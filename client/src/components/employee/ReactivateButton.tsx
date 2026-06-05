import { useState } from 'react';
import { useReactivateEmployee } from '@/hooks/useEmployees';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Button } from '@/components/ui/button';

// Rehire a former employee: clears the termination and re-enables login.
// Non-destructive, so a single confirming button (no dialog). Surfaces an inline
// error if the request fails.
export function ReactivateButton({ id }: { id: string }) {
  const [error, setError] = useState<string | null>(null);
  const reactivate = useReactivateEmployee(id);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        size="sm"
        disabled={reactivate.isPending}
        onClick={() => {
          setError(null);
          reactivate.mutate(undefined, {
            onError: (err) =>
              setError(
                isNetworkError(err)
                  ? NETWORK_ERROR_MESSAGE
                  : 'Could not reactivate. Please try again.',
              ),
          });
        }}
      >
        {reactivate.isPending ? 'Reactivating…' : 'Reactivate'}
      </Button>
      {error && <p className="form-error text-xs">{error}</p>}
    </div>
  );
}
