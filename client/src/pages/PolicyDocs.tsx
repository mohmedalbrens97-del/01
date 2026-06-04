import { usePolicyDocsPage } from '@/hooks/usePolicyDocsPage';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { DocStatus, DOC_STATUS_LABELS, type PolicyDocument } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge, badgeVariants } from '@/components/ui/badge';
import { TableRowsSkeleton } from '@/components/skeletons';
import type { VariantProps } from 'class-variance-authority';

type Tone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

// Badge colour per ingestion status. Keyed off the DocStatus union so a new
// status forces a colour decision here.
const STATUS_TONE: Record<DocStatus, Tone> = {
  [DocStatus.Processing]: 'amber',
  [DocStatus.Ready]: 'green',
  [DocStatus.Failed]: 'red',
};

function StatusCell({ doc }: { doc: PolicyDocument }) {
  return (
    <span className="flex flex-col gap-0.5">
      <Badge tone={STATUS_TONE[doc.status]} className="w-fit">
        {DOC_STATUS_LABELS[doc.status]}
      </Badge>
      {doc.status === DocStatus.Failed && doc.error && (
        <span className="form-error text-xs">{doc.error}</span>
      )}
    </span>
  );
}

// Human-readable file size from a byte count.
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export default function PolicyDocs() {
  const vm = usePolicyDocsPage();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Policy documents
        </h1>
        <p className="muted-text">
          Upload HR policy PDFs. Each is split and indexed so the assistant can
          answer employee questions from them. Processing runs in the background;
          a document is searchable once it shows as ready.
        </p>
      </div>

      {/* Upload form */}
      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <label htmlFor="policy-file" className="text-sm font-medium">
              PDF file
            </label>
            <Input
              key={vm.inputKey}
              id="policy-file"
              type="file"
              accept="application/pdf,.pdf"
              aria-invalid={!!vm.fileError}
              className="bg-white"
              onChange={(e) => vm.selectFile(e.target.files?.[0] ?? null)}
            />
            {vm.fileError && <p className="form-error">{vm.fileError}</p>}
            {vm.uploadError && <p className="form-error">{vm.uploadError}</p>}
          </div>
          <Button
            type="button"
            onClick={vm.upload}
            disabled={!vm.file || vm.isUploading}
          >
            {vm.isUploading ? 'Uploading…' : 'Upload'}
          </Button>
        </CardContent>
      </Card>

      {/* Uploaded documents */}
      <Table aria-busy={vm.isPending}>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Size</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Chunks</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vm.isPending ? (
            <TableRowsSkeleton
              rows={3}
              columns={[
                { width: 'w-40' },
                { width: 'w-12' },
                { width: 'w-16' },
                { width: 'w-8' },
                { width: 'w-16' },
              ]}
            />
          ) : vm.isError ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="form-error py-6">
                {isNetworkError(vm.error)
                  ? NETWORK_ERROR_MESSAGE
                  : 'Could not load policy documents.'}
              </TableCell>
            </TableRow>
          ) : vm.documents.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="muted-text py-6">
                No policy documents yet. Upload one above.
              </TableCell>
            </TableRow>
          ) : (
            vm.documents.map((doc) => (
              <TableRow key={doc.id}>
                <TableCell className="font-medium break-all">
                  {doc.filename}
                </TableCell>
                <TableCell>{formatBytes(doc.sizeBytes)}</TableCell>
                <TableCell>
                  <StatusCell doc={doc} />
                </TableCell>
                <TableCell>
                  {doc.status === DocStatus.Ready ? doc.chunkCount : '—'}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => vm.remove(doc)}
                      disabled={vm.deletingId === doc.id}
                    >
                      {vm.deletingId === doc.id ? 'Deleting…' : 'Delete'}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
