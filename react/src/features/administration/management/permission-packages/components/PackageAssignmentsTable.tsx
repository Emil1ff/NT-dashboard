import { useDeferredValue, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import {
  deactivatePackageAssignment,
  getPackageAssigneeOptions,
  getPackageAssignments,
  savePackageAssignment,
  type PackageAssignment
} from '@services/api/management/permission-packages/permissionPackagesApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Icons } from '@shared/components/Icons';
import { DropdownMenuItem } from '@shared/components/ui/DropdownMenu';
import { ManagementListToolbar, ManagementRowMenu } from '../../components/ManagementListControls';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@shared/components/ui/AlertDialog';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { FieldGroup } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useAppForm } from '@shared/lib/form';
import { packageAssignmentSchema } from '../schemas/permissionPackageSchemas';

type Translate = (key: TranslationKey) => string;
type Action = { kind: 'edit' | 'deactivate'; entry: PackageAssignment } | { kind: 'new' };

export function PackageAssignmentsTable({ id, onSaved }: { id: number; onSaved: () => void }) {
  const { locale, t } = useI18n();
  const [action, setAction] = useState<Action>();
  const columns = assignmentColumns(t, setAction);
  const list = useServerList(
    ['package-assignments', id, locale],
    columns,
    (options) => getPackageAssignments(id, options),
    (response) => response.meta.total
  );

  function saved() {
    setAction(undefined);
    toast.success(t('moduleAdmin.saved'));
    onSaved();
    void list.refresh().catch(() => undefined);
  }

  return (
    <section className='flex min-h-0 flex-1 flex-col'>
      <DataListTable
        fillRows
        ariaLabel={t('packages.assignments')}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        actionComponent={ManagementListToolbar}
        actionProps={{
          createLabel: t('packages.addAssignment'),
          onCreate: () => setAction({ kind: 'new' }),
          refreshing: list.refreshing,
          onRefresh: list.refresh
        }}
        options={{
          data: list.data?.data ?? [],
          columns,
          mode: 'server',
          pageCount: list.pageCount,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
      />
      {action && action.kind !== 'deactivate' && (
        <PackageAssignmentDialog
          id={id}
          entry={action.kind === 'edit' ? action.entry : undefined}
          onClose={() => setAction(undefined)}
          onSaved={saved}
        />
      )}
      {action?.kind === 'deactivate' && (
        <DeactivateAssignment
          id={id}
          entry={action.entry}
          onClose={() => setAction(undefined)}
          onSaved={saved}
        />
      )}
    </section>
  );
}

function assignmentColumns(
  t: Translate,
  onSelect: (action: Action) => void
): ColumnDef<DataTableFeatures, PackageAssignment>[] {
  return [
    {
      accessorKey: 'id',
      header: t('management.table.id'),
      enableSorting: false,
      enableHiding: false
    },
    {
      id: 'assignable_id',
      accessorFn: (entry) =>
        entry.assignable_id == null
          ? t('packages.global')
          : (entry.assignee_name ?? entry.assignable_id),
      header: t('packages.scope'),
      enableSorting: false
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('moduleStore.status')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('moduleStore.status'),
        variant: 'select',
        options: ['active', 'inactive'].map((value) => ({
          value,
          label: t(value === 'active' ? 'moduleAdmin.active' : 'moduleAdmin.inactive')
        }))
      },
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
          {t(row.original.status === 'active' ? 'moduleAdmin.active' : 'moduleAdmin.inactive')}
        </Badge>
      )
    },
    {
      accessorKey: 'starts_at',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('packages.startsAt')} />
      ),
      cell: ({ row }) => row.original.starts_at?.slice(0, 16).replace('T', ' ') ?? '—'
    },
    {
      accessorKey: 'expires_at',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('packages.expiresAt')} />
      ),
      cell: ({ row }) => row.original.expires_at?.slice(0, 16).replace('T', ' ') ?? '—'
    },
    { accessorKey: 'changed_by_name', header: t('packages.changedBy'), enableSorting: false },
    {
      id: 'actions',
      header: t('management.table.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ManagementRowMenu>
          <DropdownMenuItem onClick={() => onSelect({ kind: 'edit', entry: row.original })}>
            <Icons.edit aria-hidden='true' />
            {t('management.action.edit')}
          </DropdownMenuItem>
          {row.original.status === 'active' && (
            <DropdownMenuItem
              variant='destructive'
              onClick={() => onSelect({ kind: 'deactivate', entry: row.original })}
            >
              <Icons.lock aria-hidden='true' />
              {t('packages.deactivate')}
            </DropdownMenuItem>
          )}
        </ManagementRowMenu>
      )
    }
  ];
}

function toLocalInput(value: string | null | undefined) {
  return value?.slice(0, 16).replace(' ', 'T') ?? '';
}

function PackageAssignmentDialog({
  id,
  entry,
  onClose,
  onSaved
}: {
  id: number;
  entry?: PackageAssignment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, locale } = useI18n();
  const formId = useId();
  const [error, setError] = useState('');
  const [scope, setScope] = useState<'user' | 'global'>(
    entry?.assignable_id == null ? 'global' : 'user'
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(
    entry?.assignable_id != null
      ? {
          value: String(entry.assignable_id),
          label: entry.assignee_name ?? String(entry.assignable_id)
        }
      : undefined
  );
  const term = useDeferredValue(search.trim());
  const users = useQuery({
    queryKey: ['package-assignee-options', locale, term, page],
    queryFn: ({ signal }) => getPackageAssigneeOptions(term, page, signal),
    enabled: scope === 'user',
    retry: false,
    gcTime: 0
  });
  const options = (users.data?.data ?? []).map(({ id, name, email }) => ({
    value: String(id),
    label: name + ' · ' + email
  }));
  if (selected && !options.some((item) => item.value === selected.value)) options.unshift(selected);

  const form = useAppForm({
    defaultValues: {
      scope,
      userId: selected?.value ?? '',
      status: entry?.status ?? ('active' as const),
      starts: toLocalInput(entry?.starts_at),
      expires: toLocalInput(entry?.expires_at)
    },
    validators: {
      onSubmit: packageAssignmentSchema(
        t('customer.validation.required'),
        t('packages.invalidDates')
      )
    },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await savePackageAssignment(
          id,
          {
            assignment_scope: value.scope,
            user_id: value.scope === 'user' ? Number(value.userId) : null,
            status: value.status,
            starts_at: value.starts || null,
            expires_at: value.expires || null
          },
          entry?.id
        );
        onSaved();
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(entry ? 'packages.editAssignment' : 'packages.addAssignment')}
          </DialogTitle>
          <DialogDescription>{t('packages.limitHint')}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 overflow-y-auto px-6 py-5'>
          <form
            id={formId}
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className='grid gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='scope'
                  children={(field) => (
                    <field.SelectField
                      label={t('packages.scope')}
                      required
                      options={[
                        { value: 'global', label: t('packages.global') },
                        { value: 'user', label: t('packages.user') }
                      ]}
                      onValueChange={(value) => setScope(value === 'user' ? 'user' : 'global')}
                    />
                  )}
                />
                <form.AppField
                  name='status'
                  children={(field) => (
                    <field.SelectField
                      label={t('moduleStore.status')}
                      required
                      options={[
                        { value: 'active', label: t('moduleAdmin.active') },
                        { value: 'inactive', label: t('moduleAdmin.inactive') }
                      ]}
                    />
                  )}
                />
              </div>
              {scope === 'user' && (
                <div className='space-y-2 rounded-lg border p-3'>
                  <Input
                    aria-label={t('packages.searchUsers')}
                    placeholder={t('packages.searchUsers')}
                    value={search}
                    maxLength={100}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                  <form.AppField
                    name='userId'
                    children={(field) => (
                      <field.SelectField
                        label={t('packages.user')}
                        required
                        options={options}
                        alignItemWithTrigger={false}
                        placeholder={users.isPending ? t('common.loading') : t('common.select')}
                        onValueChange={(value) =>
                          setSelected(options.find((item) => item.value === value))
                        }
                      />
                    )}
                  />
                  {users.isError && (
                    <p role='alert' className='text-sm text-destructive'>
                      {users.error.message}
                    </p>
                  )}
                  {users.isSuccess && users.data.data.length === 0 && (
                    <p role='status' className='text-sm text-muted-foreground'>
                      {t('common.noResults')}
                    </p>
                  )}
                  {(page > 1 || (users.data?.meta.last_page ?? 1) > 1) && (
                    <div className='flex items-center justify-end gap-2'>
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        disabled={page === 1 || users.isFetching}
                        onClick={() => setPage(page - 1)}
                      >
                        {t('packages.previous')}
                      </Button>
                      <span className='text-xs tabular-nums text-muted-foreground'>{page}</span>
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        disabled={page >= (users.data?.meta.last_page ?? 1) || users.isFetching}
                        onClick={() => setPage(page + 1)}
                      >
                        {t('packages.next')}
                      </Button>
                    </div>
                  )}
                </div>
              )}
              <div className='grid gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='starts'
                  children={(field) => (
                    <field.TextField label={t('packages.startsAt')} type='datetime-local' />
                  )}
                />
                <form.AppField
                  name='expires'
                  children={(field) => (
                    <field.TextField label={t('packages.expiresAt')} type='datetime-local' />
                  )}
                />
              </div>
              {error && (
                <p role='alert' className='text-sm text-destructive'>
                  {error}
                </p>
              )}
            </FieldGroup>
          </form>
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form={formId}>{t('management.action.save')}</form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeactivateAssignment({
  id,
  entry,
  onClose,
  onSaved
}: {
  id: number;
  entry: PackageAssignment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function deactivate() {
    setBusy(true);
    setError('');
    try {
      await deactivatePackageAssignment(id, entry.id);
      onSaved();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('packages.deactivate')}</AlertDialogTitle>
          <AlertDialogDescription>{t('packages.deactivateDescription')}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={busy}
            onClick={() => void deactivate()}
          >
            {t('packages.deactivate')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
