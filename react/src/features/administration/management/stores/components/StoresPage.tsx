'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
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
  loadStoreManagementData,
  removeStoreRecord,
  saveStoreRecord,
  type StoreFormOptions,
  type StoreRecord as ManagementRecord
} from '../data/storeRecords';
import { StoreFormDialog } from './StoreFormDialog';
import { useAccess } from '@core/access/AccessProvider';

type ManagementRecordKind = 'stores';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export interface ManagementColumn {
  key: string;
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
    render: (record) => <StoreStatus status={record.status} />
  }
];

export function StoresPage() {
  const kind = 'stores' as const;
  const title = 'management.stores.title' as const;
  const description = 'management.stores.description' as const;
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const canCreate = can('store_create_edit.create') && can('stores.fields.list_button_create.view');
  const canUpdate = can('store_create_edit.update');
  const canDelete = can('stores.delete');
  const canShowActions = can('stores.fields.list_actions.view') && (canUpdate || canDelete);
  const [records, setRecords] = useState<ManagementRecord[]>([]);
  const [formOptions, setFormOptions] = useState<StoreFormOptions>();
  const [refreshing, setRefreshing] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(
    async (notify = false) => {
      setRefreshing(true);
      setLoadError('');
      try {
        const data = await loadStoreManagementData({
          includeUsers: canNavigate('users'),
          includeWarehouses: canNavigate('warehouses')
        });
        setRecords(data.records);
        setFormOptions(data.options);
        setWarnings(data.warnings);
        if (notify) toast.success(t('management.form.refreshed'));
      } catch (error) {
        const message = errorMessage(error);
        setLoadError(message);
        setWarnings([]);
        if (notify) toast.error(message);
      } finally {
        setRefreshing(false);
      }
    },
    [canNavigate, t]
  );

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Hydrate this client page from the configured API.
    void load();
  }, [load]);

  const save = useCallback(
    async (values: Omit<ManagementRecord, 'id'>, id?: string) => {
      try {
        await saveStoreRecord(values, id);
        const data = await loadStoreManagementData({
          includeUsers: canNavigate('users'),
          includeWarehouses: canNavigate('warehouses')
        });
        setRecords(data.records);
        setFormOptions(data.options);
        toast.success(t(id ? 'management.form.updated' : 'management.form.saved'));
      } catch (error) {
        toast.error(errorMessage(error));
        throw error;
      }
    },
    [canNavigate, t]
  );

  const remove = useCallback(
    async (id: string) => {
      try {
        await removeStoreRecord(id);
        const data = await loadStoreManagementData({
          includeUsers: canNavigate('users'),
          includeWarehouses: canNavigate('warehouses')
        });
        setRecords(data.records);
        setFormOptions(data.options);
        toast.success(t('management.form.deleted'));
      } catch (error) {
        toast.error(errorMessage(error));
        throw error;
      }
    },
    [canNavigate, t]
  );

  const columns = useMemo(
    () =>
      getManagementColumns(
        t,
        storeColumns,
        kind,
        formOptions,
        save,
        remove,
        canShowActions,
        canUpdate,
        canDelete
      ),
    [canDelete, canShowActions, canUpdate, formOptions, remove, save, t]
  );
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
          error={loadError}
          onRetry={() => void load()}
          options={{
            data: records,
            columns,
            mode: 'client',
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
            columns: storeColumns,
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
  canDelete: boolean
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
          {column.render?.(row.original) ?? row.original[column.key] ?? '—'}
        </div>
      ),
      enableColumnFilter: column.filterable ?? index === 0,
      meta:
        (column.filterable ?? index === 0)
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
