'use client';

import { useQuery } from '@tanstack/react-query';

import { useState, type ReactNode } from 'react';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import {
  getManagementStores,
  getManagementStoreOptions
} from '@services/api/management/stores/storeApi';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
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
import { Button } from '@shared/components/ui/Button';
import { Badge } from '@shared/components/ui/Badge';
import { Alert, AlertDescription, AlertTitle } from '@shared/components/ui/Alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  removeStoreRecord,
  saveStoreRecord,
  type StoreFormOptions,
  type StoreRecord as ManagementRecord
} from '../data/storeRecords';
import { StoreFormDialog } from './StoreFormDialog';
import { useAccess } from '@core/access/AccessProvider';
import { storeFormPermissions, storeListColumns } from '@core/access/accessConfig';
import { usePosBranch } from '@core/layout/PosBranchGate';

type ManagementRecordKind = 'stores';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export interface ManagementColumn {
  key: keyof typeof storeListColumns;
  label: TranslationKey;
  align?: 'left' | 'right';
  filterable?: boolean;
  render?: (record: ManagementRecord) => ReactNode;
}

function StoreStatus({ status }: { status: string }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'management.status.active' : 'management.status.inactive')}
    </Badge>
  );
}

const storeColumns: ManagementColumn[] = [
  { key: 'code', label: 'management.table.code', filterable: true },
  { key: 'name', label: 'management.table.name' },
  { key: 'address', label: 'management.table.address' },
  { key: 'phone', label: 'management.table.phone' },
  {
    key: 'status',
    label: 'management.table.status',
    render: (record) => (record.status ? <StoreStatus status={record.status} /> : '—')
  }
];

export function StoresPage() {
  const kind = 'stores' as const;
  const title = 'management.stores.title' as const;
  const description = 'management.stores.description' as const;
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const { selectedBranch, refreshBranches } = usePosBranch();
  const canCreate =
    can('store_create_edit.create') &&
    can('stores.fields.list_button_create.view') &&
    can(storeFormPermissions.name);
  const canUpdate = can('store_create_edit.update');
  const canDelete = can('stores.delete');
  const canShowActions = can('stores.fields.list_actions.view') && (canUpdate || canDelete);
  const canSearch = can('stores.fields.list_search.view');
  const visibleColumns = storeColumns.filter(({ key }) => can(storeListColumns[key]));
  const includeUsers =
    canUpdate &&
    canNavigate('users') &&
    (can(storeFormPermissions.manager) || can(storeFormPermissions.cashier));
  const includeWarehouses =
    canUpdate && canNavigate('warehouses') && can(storeFormPermissions.warehouse);
  const [createOpen, setCreateOpen] = useState(false);
  const [revision, setRevision] = useState(0);

  async function load(notify = false) {
    try {
      await list.refresh();
      if (notify) toast.success(t('management.form.refreshed'));
    } catch (error) {
      if (notify) toast.error(errorMessage(error));
    }
  }

  async function save(values: Omit<ManagementRecord, 'id'>, id?: string) {
    try {
      await saveStoreRecord(values, id);
      setRevision((value) => value + 1);
      refreshBranches();
      toast.success(t(id ? 'management.form.updated' : 'management.form.saved'));
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  }

  async function remove(id: string) {
    try {
      await removeStoreRecord(id);
      setRevision((value) => value + 1);
      refreshBranches();
      toast.success(t('management.form.deleted'));
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  }

  const options = useQuery({
    queryKey: ['store-options', selectedBranch.id, includeUsers, includeWarehouses],
    queryFn: () => getManagementStoreOptions({ includeUsers, includeWarehouses })
  });
  const formOptions = options.data?.options;
  const warnings = options.data?.warnings ?? [];
  const columns = getManagementColumns(
    t,
    visibleColumns,
    kind,
    formOptions,
    save,
    remove,
    canShowActions,
    canUpdate,
    canDelete,
    canSearch
  );
  const list = useServerList(
    ['management', kind, revision],
    columns,
    (request) => getManagementStores({}, request, options.data),
    (data) => data.total,
    { enabled: options.isSuccess }
  );
  const refreshing = list.loading;
  return (
    <PageContainer pageTitle={t(title)} pageDescription={t(description)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        {warnings.length > 0 && !refreshing ? (
          <Alert className='mb-4'>
            <Icons.warning />
            <AlertTitle>{t('common.noAccess')}</AlertTitle>
            <AlertDescription>{warnings.join(' · ')}</AlertDescription>
          </Alert>
        ) : null}
        <DataListTable<ManagementRecord, Omit<ManagementTableActionsProps, 'table'>>
          ariaLabel={t(title)}
          fillRows
          loading={refreshing}
          error={list.error ?? options.error?.message}
          onRetry={() => void load()}
          options={{
            data: list.data?.records ?? [],
            columns,
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={ManagementTableActions}
          actionProps={{
            title,
            columns: visibleColumns,
            showCreate: canCreate,
            showExports: false,
            showRefresh: can('stores.fields.list_button_reload.view'),
            refreshing,
            onCreate: () => setCreateOpen(true),
            onRefresh: () => void load(true)
          }}
        />
      </div>
      {canCreate ? (
        <StoreFormDialog
          kind={kind}
          open={createOpen}
          storeOptions={formOptions}
          onOpenChange={setCreateOpen}
          onSave={save}
        />
      ) : null}
    </PageContainer>
  );
}

function getManagementColumns(
  t: Translate,
  config: ManagementColumn[],
  kind: ManagementRecordKind,
  storeOptions: StoreFormOptions | undefined,
  onSave: (values: Omit<ManagementRecord, 'id'>, id?: string) => Promise<void>,
  onDelete: (id: string) => Promise<void>,
  showActions: boolean,
  canUpdate: boolean,
  canDelete: boolean,
  canSearch: boolean
): ColumnDef<DataTableFeatures, ManagementRecord>[] {
  const columns: ColumnDef<DataTableFeatures, ManagementRecord>[] = [
    {
      id: 'id',
      header: t('management.table.id'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    ...config.map<ColumnDef<DataTableFeatures, ManagementRecord>>((column, index) => ({
      id: column.key,
      accessorFn: (record) => record[column.key] ?? '',
      header: ({ column: tableColumn }) => (
        <DataTableColumnHeader column={tableColumn} label={t(column.label)} />
      ),
      cell: ({ row }) => (
        <div
          className={
            column.align === 'right'
              ? 'min-w-24 text-right tabular-nums'
              : index === 0
                ? 'min-w-36 font-medium'
                : 'min-w-24'
          }
        >
          {column.render?.(row.original) ?? (row.original[column.key] || '—')}
        </div>
      ),
      enableColumnFilter: canSearch && (column.filterable ?? index === 0),
      meta:
        canSearch && (column.filterable ?? index === 0)
          ? {
              label: t(column.label),
              placeholder: t('management.search'),
              variant: 'text',
              icon: Icons.search
            }
          : undefined
    }))
  ];
  if (showActions)
    columns.push({
      id: 'actions',
      header: t('management.table.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ManagementRowActions
          kind={kind}
          record={row.original}
          storeOptions={storeOptions}
          onSave={onSave}
          onDelete={onDelete}
          canUpdate={canUpdate}
          canDelete={canDelete}
        />
      )
    });
  return columns;
}

interface ManagementRowActionsProps {
  kind: ManagementRecordKind;
  record: ManagementRecord;
  storeOptions?: StoreFormOptions;
  onSave: (values: Omit<ManagementRecord, 'id'>, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  canUpdate: boolean;
  canDelete: boolean;
}

function ManagementRowActions({
  kind,
  record,
  storeOptions,
  onSave,
  onDelete,
  canUpdate,
  canDelete
}: ManagementRowActionsProps) {
  const { t } = useI18n();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      {canUpdate ? (
        <StoreFormDialog
          kind={kind}
          record={record}
          storeOptions={storeOptions}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSave={onSave}
        />
      ) : null}
      {canDelete ? (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('management.delete.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('management.delete.description', { name: record.name || record.code || '' })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                onClick={async (event) => {
                  event.preventDefault();
                  try {
                    await onDelete(record.id);
                    setDeleteOpen(false);
                  } catch {
                    // The page reports the transport error and keeps confirmation open.
                  }
                }}
              >
                {t('customer.actions.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={<Button variant='outline' size='icon' className='shadow-xs' />}
        >
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('customer.actions.title')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuGroup>
            {canUpdate ? (
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Icons.edit className='mr-2 size-4' aria-hidden='true' />
                {t('customer.actions.edit')}
              </DropdownMenuItem>
            ) : null}
            {canDelete ? (
              <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
                <Icons.trash className='mr-2 size-4' aria-hidden='true' />
                {t('customer.actions.delete')}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected management API error';
}

interface ManagementTableActionsProps {
  table: ReactTable<DataTableFeatures, ManagementRecord, unknown>;
  title: TranslationKey;
  columns: ManagementColumn[];
  showCreate: boolean;
  showExports: boolean;
  showRefresh: boolean;
  refreshing: boolean;
  onCreate: () => void;
  onRefresh: () => void;
}

function ManagementTableActions({
  table,
  title,
  columns,
  showCreate,
  showExports,
  showRefresh,
  refreshing,
  onCreate,
  onRefresh
}: ManagementTableActionsProps) {
  const { locale, t } = useI18n();

  return (
    <DataTableActionGroup>
      {showCreate ? (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' aria-hidden='true' />
          {t('management.action.create')}
        </Button>
      ) : null}
      {showExports ? (
        <DataTableExportButtons<ManagementRecord>
          table={table}
          columns={columns.map((column) => ({
            label: t(column.label),
            getValue: (record) => record[column.key] ?? ''
          }))}
          fileName='management'
          title={t(title)}
          locale={locale}
          labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('management.action.print') }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
        />
      ) : null}
      {showRefresh ? (
        <Button variant='outline' disabled={refreshing} onClick={onRefresh}>
          <Icons.refresh
            data-icon='inline-start'
            className={refreshing ? 'motion-safe:animate-spin' : undefined}
          />
          {t('management.action.refresh')}
        </Button>
      ) : null}
    </DataTableActionGroup>
  );
}
