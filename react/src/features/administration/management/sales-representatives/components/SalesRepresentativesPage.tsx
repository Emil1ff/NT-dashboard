'use client';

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
  getManagementSalesRepresentativePage,
  type SalesRepresentativeInput
} from '@services/api/management/sales-representatives/salesRepresentativeApi';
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
  removeSalesRepresentativeRecord,
  saveSalesRepresentativeRecord,
  type SalesRepresentativeRecord as ManagementRecord
} from '../data/salesRepresentativeRecords';
import { SalesRepresentativeDetailDialog } from './SalesRepresentativeDetailDialog';
import { SalesRepresentativeFormDialog } from './SalesRepresentativeFormDialog';
import { useAccess } from '@core/access/AccessProvider';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export interface ManagementColumn {
  key: string;
  label: TranslationKey;
  align?: 'left' | 'right';
  variant?: 'text' | 'select' | 'number';
  field:
    'list_name' | 'list_email' | 'list_bonus_method' | 'list_bonus_percent' | 'list_bonus_tiers';
  render?: (record: ManagementRecord) => ReactNode;
}

function BonusMethod({ method }: { method: string }) {
  const { t } = useI18n();
  if (method !== 'flat' && method !== 'staged') return method || '—';
  return t(method === 'staged' ? 'management.bonus.staged' : 'management.bonus.flat');
}

const salesRepresentativeColumns: ManagementColumn[] = [
  {
    key: 'name',
    label: 'management.table.name',
    field: 'list_name',
    variant: 'text'
  },
  {
    key: 'email',
    label: 'management.table.email',
    field: 'list_email',
    variant: 'text'
  },
  {
    key: 'bonusMethod',
    label: 'management.table.bonusMethod',
    field: 'list_bonus_method',
    variant: 'select',
    render: (record) => <BonusMethod method={record.bonusMethod} />
  },
  {
    key: 'bonusPercent',
    label: 'management.table.bonusPercent',
    align: 'right',
    field: 'list_bonus_percent',
    variant: 'number'
  },
  {
    key: 'bonusStages',
    label: 'management.table.bonusStages',
    field: 'list_bonus_tiers'
  }
];

export function SalesRepresentativesPage() {
  const kind = 'salesRepresentatives' as const;
  const title = 'management.salesRepresentatives.title' as const;
  const description = 'management.salesRepresentatives.description' as const;
  const { t } = useI18n();
  const { can } = useAccess();
  const canCreate =
    can('sale_representative_create_edit.create') &&
    can('sale_representatives.fields.list_button_create.view') &&
    can('sale_representative_create_edit.fields.name.update');
  const showRows = can('sale_representatives.fields.list_table.view');
  const canView = can('sale_representative_detail.view');
  const canUpdate = can('sale_representative_create_edit.update');
  const canDelete = can('sale_representatives.delete');
  const canShowActions =
    can('sale_representatives.fields.list_actions.view') && (canView || canUpdate || canDelete);
  const exportFormats = (
    [
      ['csv', 'sale_representatives.fields.list_button_csv.view'],
      ['excel', 'sale_representatives.fields.list_button_excel.view'],
      ['pdf', 'sale_representatives.fields.list_button_pdf.view'],
      ['print', 'sale_representatives.fields.list_button_print.view']
    ] as const
  )
    .filter(([, permission]) => can(permission))
    .map(([format]) => format);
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

  async function save(values: SalesRepresentativeInput, id?: string) {
    try {
      await saveSalesRepresentativeRecord(values, id);
      setRevision((value) => value + 1);
      toast.success(t(id ? 'management.form.updated' : 'management.form.saved'));
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  }

  async function remove(id: string) {
    try {
      await removeSalesRepresentativeRecord(id);
      setRevision((value) => value + 1);
      toast.success(t('management.form.deleted'));
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  }

  const visibleColumns = salesRepresentativeColumns.filter(({ field }) =>
    can(`sale_representatives.fields.${field}.view`)
  );
  const columns = getManagementColumns(
    t,
    visibleColumns,
    showRows && can('sale_representatives.fields.list_search.view'),
    save,
    remove,
    canShowActions,
    canView,
    canUpdate,
    canDelete
  );
  const list = useServerList(
    ['management', kind, revision],
    columns,
    getManagementSalesRepresentativePage,
    (data) => data.total,
    { enabled: showRows }
  );
  const refreshing = list.loading;
  return (
    <PageContainer pageTitle={t(title)} pageDescription={t(description)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<ManagementRecord, Omit<ManagementTableActionsProps, 'table'>>
          ariaLabel={t(title)}
          fillRows
          showRows={showRows}
          loading={refreshing}
          error={list.error}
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
            exportFormats: showRows ? exportFormats : [],
            showRefresh: can('sale_representatives.fields.list_button_reload.view'),
            refreshing,
            onCreate: () => setCreateOpen(true),
            onRefresh: () => void load(true)
          }}
        />
      </div>
      {canCreate ? (
        <SalesRepresentativeFormDialog
          open={createOpen}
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
  canSearch: boolean,
  onSave: (values: SalesRepresentativeInput, id?: string) => Promise<void>,
  onDelete: (id: string) => Promise<void>,
  showActions: boolean,
  canView: boolean,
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
      enableSorting: Boolean(column.variant),
      enableColumnFilter: canSearch && Boolean(column.variant),
      meta:
        canSearch && column.variant
          ? {
              label: t(column.label),
              placeholder: t('management.search'),
              variant: column.variant,
              options:
                column.variant === 'select'
                  ? [
                      { value: '1', label: t('management.bonus.flat') },
                      { value: '2', label: t('management.bonus.staged') }
                    ]
                  : undefined,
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
          record={row.original}
          onSave={onSave}
          onDelete={onDelete}
          canView={canView}
          canUpdate={canUpdate}
          canDelete={canDelete}
        />
      )
    });
  return columns;
}

interface ManagementRowActionsProps {
  canView: boolean;
  record: ManagementRecord;
  onSave: (values: SalesRepresentativeInput, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  canUpdate: boolean;
  canDelete: boolean;
}

function ManagementRowActions({
  canView,
  record,
  onSave,
  onDelete,
  canUpdate,
  canDelete
}: ManagementRowActionsProps) {
  const { t } = useI18n();
  const [detailOpen, setDetailOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      {canView && detailOpen && (
        <SalesRepresentativeDetailDialog
          id={record.id}
          open={detailOpen}
          onOpenChange={setDetailOpen}
        />
      )}
      {canUpdate && editOpen ? (
        <SalesRepresentativeFormDialog
          id={record.id}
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
                {t('management.delete.description', {
                  name: record.name || record.id
                })}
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
            {canView && (
              <DropdownMenuItem onClick={() => setDetailOpen(true)}>
                {t('customer.actions.view')}
              </DropdownMenuItem>
            )}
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
  exportFormats: Array<'csv' | 'excel' | 'pdf' | 'print'>;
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
  exportFormats,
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
      {exportFormats.length > 0 ? (
        <DataTableExportButtons<ManagementRecord>
          table={table}
          columns={columns.map((column) => ({
            label: t(column.label),
            getValue: (record) => record[column.key] ?? ''
          }))}
          fileName='management'
          title={t(title)}
          locale={locale}
          labels={{
            csv: 'CSV',
            excel: 'Excel',
            pdf: 'PDF',
            print: t('management.action.print')
          }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
          formats={exportFormats}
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
