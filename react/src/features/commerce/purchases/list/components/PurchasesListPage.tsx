'use client';

import { useState } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { useAccess } from '@core/access/AccessProvider';
import { purchaseExportFormats, purchaseTablePermissionModules } from '@core/access/accessConfig';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { PurchaseDetailAction } from '../../components/PurchaseDetailAction';
import { PurchaseReceiveApprovalDialog } from '../../components/PurchaseReceiveApprovalDialog';
import {
  createPurchase,
  getPurchaseOptions,
  getPurchases
} from '@services/api/purchase/purchaseApi';
import type {
  PurchaseInput,
  PurchaseOptions,
  PurchasePageKind,
  PurchaseRecord
} from '@services/api/purchase/purchaseTypes';
import { PurchaseFormDialog } from './PurchaseFormDialog';
import { PurchaseImportDialog } from './PurchaseImportDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const pageCopy: Record<PurchasePageKind, { title: TranslationKey; fileName: string }> = {
  list: { title: 'purchase.list.title', fileName: 'purchases' },
  orders: { title: 'purchase.orders.title', fileName: 'purchase-orders' },
  receipts: { title: 'purchase.receipts.title', fileName: 'purchase-receipts' },
  returns: { title: 'purchase.returns.title', fileName: 'purchase-returns' }
};

// page-convention: interaction-form for the server-side purchase number search.
export function PurchasesListPage({ kind = 'list' }: { kind?: PurchasePageKind }) {
  const { t } = useI18n();
  const { can } = useAccess();
  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [approvalOpen, setApprovalOpen] = useState(false);
  const canSearch =
    (kind === 'list' && can('purchases.fields.purchase_number.view')) ||
    (kind === 'orders' && can('purchase_orders.fields.purchase_number.view'));
  const canCreate = (kind === 'list' || kind === 'orders') && can('purchase_create_edit.create');
  const canImport = (kind === 'list' || kind === 'orders') && can('purchases.import');
  const canReview = kind === 'receipts' && can('purchase_receive_detail.view');
  const columns = getColumns(t, kind, reloadCurrentPage);
  const purchases = useServerList(
    ['purchases', kind, canSearch ? search : ''],
    columns,
    (options) =>
      getPurchases(
        kind,
        options.page,
        options.perPage,
        canSearch ? search : '',
        options.signal,
        options.query
      ),
    (data) => data.total,
    { pageSize: 10 }
  );
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [purchaseOptions, setPurchaseOptions] = useState<PurchaseOptions | null>(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState('');

  async function loadPurchaseOptions() {
    setOptionsLoading(true);
    setOptionsError('');
    setPurchaseOptions(null);
    try {
      setPurchaseOptions(await getPurchaseOptions());
    } catch (reason) {
      setOptionsError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setOptionsLoading(false);
    }
  }

  function openForm() {
    setFormOpen(true);
    void loadPurchaseOptions();
  }

  async function refresh() {
    try {
      await purchases.refresh();
      toast.success(t('purchase.refreshed'));
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : t('common.error'));
    }
  }

  function reloadCurrentPage() {
    void purchases.refresh().catch(() => undefined);
  }

  async function save(values: PurchaseInput, submissionKey: string) {
    await createPurchase(values, submissionKey);
    reloadCurrentPage();
    setFormOpen(false);
    toast.success(t('purchase.created'));
  }

  return (
    <PageContainer
      pageTitle={t(pageCopy[kind].title)}
      scrollMode='contained'
      pageHeaderAction={
        <div className='flex flex-wrap items-center gap-2'>
          {canSearch && (
            <form
              className='flex gap-2'
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(input.trim());
                void setPage(1);
              }}
            >
              <Input
                aria-label={t('purchase.search')}
                placeholder={t('purchase.search')}
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
              <Button type='submit' variant='outline'>
                {t('returnFlow.search')}
              </Button>
            </form>
          )}
          {canReview && (
            <Button variant='outline' onClick={() => setApprovalOpen(true)}>
              {t('purchase.flow.approvals')}
            </Button>
          )}
        </div>
      }
    >
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<PurchaseRecord, Omit<PurchaseTableActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(pageCopy[kind].title)}
          fillRows
          loading={purchases.loading}
          error={purchases.error}
          onRetry={reloadCurrentPage}
          options={{
            data: purchases.data?.items ?? [],
            columns,
            mode: 'server',
            pageCount: purchases.pageCount,
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 10 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={PurchaseTableActions}
          actionProps={{
            kind,
            canCreate,
            canImport,
            onCreate: openForm,
            onImport: () => setImportOpen(true),
            onRefresh: refresh
          }}
        />
      </div>

      {canCreate && formOpen ? (
        <PurchaseFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          onSave={save}
          options={purchaseOptions}
          optionsLoading={optionsLoading}
          optionsError={optionsError}
          onRetryOptions={() => void loadPurchaseOptions()}
        />
      ) : null}
      {canImport && importOpen ? (
        <PurchaseImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onImported={reloadCurrentPage}
        />
      ) : null}
      {canReview && approvalOpen && (
        <PurchaseReceiveApprovalDialog
          onClose={() => setApprovalOpen(false)}
          onApproved={reloadCurrentPage}
        />
      )}
    </PageContainer>
  );
}

function sortableColumn(
  accessorKey: keyof PurchaseRecord,
  label: TranslationKey,
  t: Translate,
  options?: {
    filter?: boolean;
    sort?: boolean;
    cell?: ColumnDef<DataTableFeatures, PurchaseRecord>['cell'];
  }
): ColumnDef<DataTableFeatures, PurchaseRecord> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    enableSorting: options?.sort === true,
    enableColumnFilter: false,
    meta: {
      label: t(label),
      ...(options?.filter
        ? { placeholder: t('purchase.search'), variant: 'text' as const, icon: Icons.search }
        : {})
    },
    cell: options?.cell
  };
}

function getColumns(
  t: Translate,
  kind: PurchasePageKind,
  onChanged: () => void
): ColumnDef<DataTableFeatures, PurchaseRecord>[] {
  const columns: ColumnDef<DataTableFeatures, PurchaseRecord>[] = [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    sortableColumn('purchaseNumber', 'purchase.field.number', t, {
      filter: true,
      sort: true,
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    }),
    sortableColumn('supplierName', 'purchase.field.supplier', t),
    sortableColumn('warehouse', 'purchase.field.warehouse', t)
  ];

  if (kind === 'receipts') columns.push(sortableColumn('type', 'purchase.field.type', t));

  columns.push(
    sortableColumn('date', 'purchase.field.date', t, { sort: true }),
    sortableColumn('total', 'purchase.field.total', t, {
      sort: kind !== 'receipts',
      cell: ({ cell }) => <CurrencyCell value={cell.getValue<number>()} />
    })
  );

  if (kind === 'list') {
    columns.push(
      sortableColumn('receivedQuantity', 'purchase.field.receivedQuantity', t, {
        cell: ({ cell }) => <NumberCell value={cell.getValue<number>()} />
      }),
      sortableColumn('accepted', 'purchase.field.accepted', t, {
        cell: ({ cell }) => <AcceptedBadge value={cell.getValue<boolean>()} />
      }),
      sortableColumn('conflictProducts', 'purchase.field.conflictProducts', t, {
        cell: ({ cell }) => <NumberCell value={cell.getValue<number>()} />
      })
    );
  }

  if (kind === 'orders') {
    columns.push(
      sortableColumn('orderedQuantity', 'purchase.field.orderedQuantity', t, {
        cell: ({ cell }) => <NumberCell value={cell.getValue<number>()} />
      }),
      sortableColumn('purchaseStatus', 'purchase.field.status', t, {
        sort: true,
        cell: ({ row }) => <PurchaseStatusBadge status={row.original.purchaseStatus} />
      }),
      sortableColumn('receivedQuantity', 'purchase.field.receivedQuantity', t, {
        cell: ({ cell }) => <NumberCell value={cell.getValue<number>()} />
      })
    );
  }

  if (kind === 'receipts' || kind === 'returns') {
    columns.push(
      sortableColumn('totalProducts', 'purchase.field.totalProducts', t, {
        cell: ({ cell }) => <NumberCell value={cell.getValue<number>()} />
      })
    );
  }

  columns.push({
    id: 'actions',
    header: t('product.action.actions'),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <PurchaseDetailAction item={row.original} kind={kind} onChanged={onChanged} />
    )
  });

  return columns;
}

function NumberCell({ value }: { value?: number }) {
  return <span className='tabular-nums'>{value ?? '—'}</span>;
}

function CurrencyCell({ value }: { value?: number }) {
  const { locale } = useI18n();
  return <span className='tabular-nums'>{formatCurrency(locale, value ?? 0)}</span>;
}

function AcceptedBadge({ value }: { value?: boolean }) {
  const { t } = useI18n();
  if (value === undefined) return <span className='text-muted-foreground'>—</span>;
  return (
    <Badge variant={value ? 'default' : 'secondary'}>
      {t(value ? 'purchase.accepted.yes' : 'purchase.accepted.no')}
    </Badge>
  );
}

function PurchaseStatusBadge({ status }: { status?: PurchaseRecord['purchaseStatus'] }) {
  const { t } = useI18n();
  if (!status) return <span className='text-muted-foreground'>—</span>;
  const labels = {
    pending: 'purchase.status.pending',
    approved: 'purchase.status.approved',
    completed: 'purchase.status.completed',
    cancelled: 'purchase.status.cancelled'
  } as const;
  return (
    <Badge
      variant={
        status === 'completed' || status === 'approved'
          ? 'default'
          : status === 'cancelled'
            ? 'destructive'
            : 'secondary'
      }
    >
      {t(labels[status])}
    </Badge>
  );
}

interface PurchaseTableActionsProps {
  table: ReactTable<DataTableFeatures, PurchaseRecord, unknown>;
  kind: PurchasePageKind;
  canCreate: boolean;
  canImport: boolean;
  onCreate: () => void;
  onImport: () => void;
  onRefresh: () => void;
}

function PurchaseTableActions({
  table,
  kind,
  canCreate,
  canImport,
  onCreate,
  onImport,
  onRefresh
}: PurchaseTableActionsProps) {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const module = purchaseTablePermissionModules[kind];
  const formats = purchaseExportFormats.filter((format) => can(`${module}.${format}`));
  const exportColumns: DataTableExportColumn<PurchaseRecord>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('purchase.field.number'), getValue: (item) => item.purchaseNumber },
    { label: t('purchase.field.supplier'), getValue: (item) => item.supplierName },
    { label: t('purchase.field.warehouse'), getValue: (item) => item.warehouse },
    { label: t('purchase.field.date'), getValue: (item) => item.date },
    { label: t('purchase.field.total'), getValue: (item) => item.total }
  ];

  return (
    <DataTableActionGroup>
      {canCreate && (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {t('warehouse.add')}
        </Button>
      )}
      {canImport && (
        <Button variant='outline' onClick={onImport}>
          <Icons.upload data-icon='inline-start' />
          {t('purchase.import.action')}
        </Button>
      )}
      <DataTableExportButtons<PurchaseRecord>
        table={table}
        columns={exportColumns}
        fileName={pageCopy[kind].fileName}
        title={t(pageCopy[kind].title)}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
        formats={formats}
      />
      {can(`${module}.reload`) && (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      )}
    </DataTableActionGroup>
  );
}
