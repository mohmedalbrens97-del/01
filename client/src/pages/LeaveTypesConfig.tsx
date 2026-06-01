import { useLeaveTypesConfig } from '@/hooks/useLeaveTypesConfig';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { FormField } from '@/components/form/FormField';
import { TableRowsSkeleton } from '@/components/skeletons';

export default function LeaveTypesConfig() {
  const vm = useLeaveTypesConfig();
  const { register, errors, editingId } = vm;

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
              <Input
                id="color"
                placeholder="#3b82f6"
                autoComplete="off"
                aria-invalid={!!errors.color}
                {...register('color')}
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
      <Card>
        <CardContent className="pt-6">
          <table className="w-full text-sm" aria-busy={vm.isPending}>
            <thead className="border-b bg-muted/40 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Default days</th>
                <th className="px-4 py-2 font-medium">Color</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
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
                <tr>
                  <td colSpan={5} className="form-error px-4 py-6">
                    {isNetworkError(vm.error)
                      ? NETWORK_ERROR_MESSAGE
                      : 'Could not load leave types.'}
                  </td>
                </tr>
              ) : vm.types.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted-text px-4 py-6">
                    No leave types yet. Add one above.
                  </td>
                </tr>
              ) : (
                vm.types.map((type) => (
                  <tr
                    key={type.id}
                    className="border-b last:border-0"
                    data-inactive={!type.isActive}
                  >
                    <td className="px-4 py-2 font-medium">{type.name}</td>
                    <td className="px-4 py-2">{type.defaultAllocation}</td>
                    <td className="px-4 py-2">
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
                    </td>
                    <td className="px-4 py-2">
                      {type.isActive ? (
                        'Active'
                      ) : (
                        <span className="muted-text">Inactive</span>
                      )}
                    </td>
                    <td className="px-4 py-2">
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
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
