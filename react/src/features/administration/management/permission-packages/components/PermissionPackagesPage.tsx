import { useId, useState } from 'react';
import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import {
  getPackageList,
  savePackage,
  type PermissionPackage
} from '@services/api/management/permission-packages/permissionPackagesApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Icons } from '@shared/components/Icons';
import { DropdownMenuItem } from '@shared/components/ui/DropdownMenu';
import { ManagementListToolbar, ManagementRowMenu } from '../../components/ManagementListControls';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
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
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useAppForm } from '@shared/lib/form';
import { packageMetadataSchema } from '../schemas/permissionPackageSchemas';

type Translate = (key: TranslationKey) => string;

export function PermissionPackagesPage() {
  const { t, locale } = useI18n();
  const [editing, setEditing] = useState<PermissionPackage | 'new'>();
  const columns = packageColumns(t, setEditing);
  const list = useServerList(
    ['permission-packages', locale],
    columns,
    getPackageList,
    (result) => result.meta.total
  );

  return (
    <PageContainer pageTitle={t('packages.title')} scrollMode='contained'>
      <DataListTable
        fillRows
        ariaLabel={t('packages.title')}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        actionComponent={ManagementListToolbar}
        actionProps={{
          createLabel: t('packages.create'),
          onCreate: () => setEditing('new'),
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
      {editing && (
        <PackageMetadataDialog
          entry={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            void list.refresh().catch(() => undefined);
          }}
        />
      )}
    </PageContainer>
  );
}

function packageColumns(
  t: Translate,
  onEdit: (entry: PermissionPackage) => void
): ColumnDef<DataTableFeatures, PermissionPackage>[] {
  return [
    {
      accessorKey: 'id',
      header: t('management.table.id'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('management.table.name')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('management.table.name'), variant: 'text', placeholder: t('common.search') },
      cell: ({ row }) => (
        <Link
          className='font-semibold text-primary hover:underline'
          href={`/dashboard/permission-packages/${row.original.id}`}
        >
          {row.original.name}
        </Link>
      )
    },
    { accessorKey: 'key', header: t('packages.key'), enableSorting: false },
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
      accessorKey: 'sort_order',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('packages.sortOrder')} />
      )
    },
    { accessorKey: 'assignments_count', header: t('packages.assignments'), enableSorting: false },
    {
      id: 'actions',
      header: t('management.table.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ManagementRowMenu>
          <DropdownMenuItem
            render={
              <Link
                href={`/dashboard/permission-packages/${row.original.id}`}
                aria-label={t('customer.actions.view')}
              />
            }
          >
            <Icons.eye aria-hidden='true' />
            {t('customer.actions.view')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onEdit(row.original)}>
            <Icons.edit aria-hidden='true' />
            {t('packages.edit')}
          </DropdownMenuItem>
        </ManagementRowMenu>
      )
    }
  ];
}

export function PackageMetadataDialog({
  entry,
  onClose,
  onSaved
}: {
  entry?: PermissionPackage;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [error, setError] = useState('');
  const form = useAppForm({
    defaultValues: {
      key: entry?.key ?? '',
      name: entry?.name ?? '',
      description: entry?.description ?? '',
      status: entry?.status ?? ('active' as const),
      sortOrder: String(entry?.sort_order ?? 0)
    },
    validators: { onSubmit: packageMetadataSchema(t('customer.validation.required')) },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await savePackage(
          {
            key: value.key.trim(),
            name: value.name.trim(),
            description: value.description.trim() || null,
            status: value.status,
            sort_order: Number(value.sortOrder)
          },
          entry?.id
        );
        toast.success(t('moduleAdmin.saved'));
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
          <DialogTitle>{t(entry ? 'packages.edit' : 'packages.create')}</DialogTitle>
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
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField label={t('management.table.name')} required maxLength={255} />
                )}
              />
              <form.AppField
                name='key'
                children={(field) => (
                  <field.TextField label={t('packages.key')} required maxLength={100} />
                )}
              />
              <div className='grid gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='status'
                  children={(field) => (
                    <field.SelectField
                      label={t('moduleStore.status')}
                      options={[
                        { value: 'active', label: t('moduleAdmin.active') },
                        { value: 'inactive', label: t('moduleAdmin.inactive') }
                      ]}
                    />
                  )}
                />
                <form.AppField
                  name='sortOrder'
                  children={(field) => (
                    <field.TextField label={t('packages.sortOrder')} inputMode='numeric' />
                  )}
                />
              </div>
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField label={t('moduleAdmin.description')} rows={4} />
                )}
              />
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
