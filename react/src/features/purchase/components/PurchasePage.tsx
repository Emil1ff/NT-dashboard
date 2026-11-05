'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { createPurchase, getPurchases } from '@services/api/purchase/purchaseApi';
import type {
  PurchaseInput,
  PurchasePageKind,
  PurchaseRecord,
  PurchaseResponse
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

export function PurchasePage({
  kind,
  data
}: {
  kind: PurchasePageKind;
  data: PurchaseResponse;
}) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  async function refresh() {
    const response = await getPurchases(kind);
    setItems(response.items);
    toast.success(t('purchase.refreshed'));
  }

  async function save(values: PurchaseInput) {
    const response = await createPurchase(values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('purchase.created'));
  }

  return (
    <PageContainer pageTitle={t(pageCopy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<PurchaseRecord, Omit<PurchaseTableActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(pageCopy[kind].title)}
          fillRows
          options={{
            data: items,
            columns: getColumns(t, kind),
            mode: 'client',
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
            onCreate: () => setFormOpen(true),
            onImport: () => setImportOpen(true),
            onRefresh: refresh
          }}
        />
      </div>

      {kind === 'list' && formOpen ? (
        <PurchaseFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={save} />
      ) : null}
      {kind === 'list' && importOpen ? (
        <PurchaseImportDialog open={importOpen} onOpenChange={setImportOpen} />
      ) : null}
    </PageContainer>
  );
}

function sortableColumn(
  accessorKey: keyof PurchaseRecord,
  label: TranslationKey,
  t: Translate,
  options?: { filter?: boolean; cell?: ColumnDef<DataTableFeatures, PurchaseRecord>['cell'] }
): ColumnDef<DataTableFeatures, PurchaseRecord> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    enableColumnFilter: options?.filter,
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
  kind: PurchasePageKind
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
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    }),
    sortableColumn('supplierName', 'purchase.field.supplier', t),
    sortableColumn('warehouse', 'purchase.field.warehouse', t)
  ];

  if (kind === 'receipts') columns.push(sortableColumn('type', 'purchase.field.type', t));

  columns.push(
    sortableColumn('date', 'purchase.field.date', t),
    sortableColumn('total', 'purchase.field.total', t, {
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
    cell: ({ row }) => <PurchaseRowActions item={row.original} />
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

function PurchaseRowActions({ item }: { item: PurchaseRecord }) {
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        <DropdownMenuItem
          onClick={() => toast.info(t('purchase.details', { number: item.purchaseNumber }))}
        >
          <Icons.eye className='mr-2 size-4' />
          {t('customer.actions.view')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface PurchaseTableActionsProps {
  table: ReactTable<DataTableFeatures, PurchaseRecord, unknown>;
  kind: PurchasePageKind;
  onCreate: () => void;
  onImport: () => void;
  onRefresh: () => void;
}

function PurchaseTableActions({
  table,
  kind,
  onCreate,
  onImport,
  onRefresh
}: PurchaseTableActionsProps) {
  const { locale, t } = useI18n();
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
      {kind === 'list' ? (
        <>
          <Button onClick={onCreate}>
            <Icons.add data-icon='inline-start' />
            {t('warehouse.add')}
          </Button>
          <Button variant='outline' onClick={onImport}>
            <Icons.upload data-icon='inline-start' />
            {t('purchase.import.action')}
          </Button>
        </>
      ) : null}
      <DataTableExportButtons<PurchaseRecord>
        table={table}
        columns={exportColumns}
        fileName={pageCopy[kind].fileName}
        title={t(pageCopy[kind].title)}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
