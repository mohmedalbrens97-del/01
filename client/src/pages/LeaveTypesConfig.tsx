import { Controller } from 'react-hook-form';
import { useLeaveTypesConfig } from '@/hooks/useLeaveTypesConfig';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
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
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/form/FormField';
import { ColorPicker } from '@/components/form/ColorPicker';
import { TableRowsSkeleton } from '@/components/skeletons';

export default function LeaveTypesConfig() {
  const vm = useLeaveTypesConfig();
  const { register, control, errors, editingId } = vm;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Leave types</h1>
        <p className="muted-text">
          Categories employees choose when requesting leave. Deactivated types
          stay on past requests but can't be picked for new ones.
        </p>
      </div>

      {/* Create / edit form */}
      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
            <FormField label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                autoComplete="off"
                aria-invalid={!!errors.name}
                {...register('name')}
              />
            </FormField>

            <FormField
              label="Default days per year"
              htmlFor="defaultAllocation"
              error={errors.defaultAllocation?.message}
            >
              <Input
                id="defaultAllocation"
                type="number"
                min={0}
                max={365}
                aria-invalid={!!errors.defaultAllocation}
                {...register('defaultAllocation')}
              />
            </FormField>

            <FormField
              label="Calendar color (optional)"
              htmlFor="color"
              error={errors.color?.message}
            >
              <Controller
                control={control}
                name="color"
                render={({ field }) => (
                  <ColorPicker
                    id="color"
                    aria-label="Calendar color"
                    value={field.value}
                    onChange={field.onChange}
                    aria-invalid={!!errors.color}
                  />
                )}
              />
            </FormField>

            <div className="flex gap-3">
              <Button type="submit" disabled={vm.isSaving}>
                {vm.isSaving
                  ? 'Saving…'
                  : editingId
                    ? 'Save changes'
                    : 'Add leave type'}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={vm.cancelEdit}
                  disabled={vm.isSaving}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Existing types */}
      <Table aria-busy={vm.isPending}>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Default days</TableHead>
            <TableHead>Color</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vm.isPending ? (
            <TableRowsSkeleton
              rows={4}
              columns={[
                { width: 'w-24' },
                { width: 'w-10' },
                { width: 'w-10' },
                { width: 'w-16' },
                { width: 'w-24' },
              ]}
            />
          ) : vm.isError ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="form-error py-6">
                {isNetworkError(vm.error)
                  ? NETWORK_ERROR_MESSAGE
                  : 'Could not load leave types.'}
              </TableCell>
            </TableRow>
          ) : vm.types.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="muted-text py-6">
                No leave types yet. Add one above.
              </TableCell>
            </TableRow>
          ) : (
            vm.types.map((type) => (
              <TableRow key={type.id} data-inactive={!type.isActive}>
                <TableCell className="font-medium">{type.name}</TableCell>
                <TableCell>{type.defaultAllocation}</TableCell>
                <TableCell>
                  {type.color ? (
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-4 w-4 rounded-full border"
                        style={{ backgroundColor: type.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs">{type.color}</span>
                    </span>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>
                  <Badge tone={type.isActive ? 'teal' : 'neutral'}>
                    {type.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => vm.startEdit(type)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => vm.toggleActive(type)}
                    >
                      {type.isActive ? 'Deactivate' : 'Activate'}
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
