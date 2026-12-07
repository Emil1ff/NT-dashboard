'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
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
import { useAccess } from '@core/access/AccessProvider';
import { purchaseExportFormats } from '@core/access/accessConfig';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { SaleDetailAction } from './SaleDetailAction';
import { getSales, getSalesWarehouseNames } from '@services/api/sales/salesApi';
import type { SaleMode, SaleRecord } from '@services/api/sales/salesTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function SalesPage({ mode = 'normal' }: { mode?: SaleMode }) {
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const navigate = useNavigate();
  const ordered = mode === 'ordered';
  const tableModule = ordered ? 'invoice_backorders' : 'invoices';
  const canSearch = can(`${tableModule}.search`);
  const canReload = can(`${tableModule}.reload`);
  const formats = purchaseExportFormats.filter((format) => can(`${tableModule}.${format}`));
  const canCreate = can(ordered ? 'invoice_backorder_create.create' : 'invoice_create_edit.create');
  const canList = !ordered || can('invoice_backorders.view');
  const title = t(ordered ? 'sales.checkout.orderTitle' : 'sales.title');
  const createLabel = t(ordered ? 'sales.checkout.newOrder' : 'sales.newSale');
  const canListWarehouses = can('warehouses.list');
  const canViewInvoice = can('invoice_detail.view');
  const canOpenApprovals = !ordered && canNavigate('invoices.price_approvals');
  const [items, setItems] = useState<SaleRecord[]>([]);
  const [warehouseNames, setWarehouseNames] = useState<Map<number, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const load = useCallback(
    async (announce = false) => {
      if (!canList) return;
      setLoading(true);
      setError('');
      try {
        const response = await getSales(mode, page);
        setItems(response.items);
        setLastPage(response.lastPage);
        if (announce) toast.success(t('sales.refreshed'));
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setLoading(false);
      }
    },
    [canList, mode, page, t]
  );

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load sales history while the cashier action is available.
    void load();
  }, [load]);

  const needsWarehouseNames =
    canListWarehouses &&
    !warehouseNames &&
    items.some((item) => !item.warehouse && item.warehouseId > 0);
  useEffect(() => {
    if (!needsWarehouseNames) return;
    let active = true;
    void getSalesWarehouseNames().then(
      (names) => {
        if (active) setWarehouseNames(names);
      },
      () => {
        if (active) setWarehouseNames(new Map());
      }
    );
    return () => {
      active = false;
    };
  }, [needsWarehouseNames]);

  const rows = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        warehouse: item.warehouse || warehouseNames?.get(item.warehouseId) || '—'
      })),
    [items, warehouseNames]
  );
  const openCashier = () =>
    navigate(
      ordered ? '/dashboard/accounting/order-sales/create' : '/dashboard/accounting/sales/create'
    );

  return (
    <PageContainer
      pageTitle={title}
      scrollMode='contained'
      pageHeaderAction={
        <div className='flex flex-wrap gap-2'>
          {canOpenApprovals && (
            <Button
              variant='outline'
              onClick={() => navigate('/dashboard/accounting/price-approvals')}
            >
              {t('sales.approval.title')}
            </Button>
          )}
          {ordered && canNavigate('invoices.backorder.create') ? (
            <Button
              variant='outline'
              onClick={() => navigate('/dashboard/accounting/order-sales/drafts')}
            >
              {t('orderedSales.title')}
            </Button>
          ) : null}
          {canCreate && (!canList || loading || error) ? (
            <Button onClick={openCashier}>
              <Icons.add data-icon='inline-start' />
              {createLabel}
            </Button>
          ) : null}
        </div>
      }
    >
      {canList ? (
        <div className='flex min-h-0 flex-1 flex-col gap-2'>
          <DataListTable<SaleRecord, Omit<SalesTableActionsProps, 'table'>>
            ariaLabel={title}
            loading={loading}
            error={error}
            onRetry={canReload ? () => void load() : undefined}
            fillRows
            options={{
              data: rows,
              columns: getColumns(t, canViewInvoice, canSearch, () => void load()),
              mode: 'client',
              shallow: true,
              debounceMs: 300,
              initialState: {
                pagination: { pageIndex: 0, pageSize: 10 },
                columnPinning: { start: [], end: ['actions'] }
              }
            }}
            actionComponent={SalesTableActions}
            actionProps={{
              canCreate,
              canReload,
              formats,
              createLabel,
              onCreate: openCashier,
              onRefresh: () => void load(true)
            }}
          />
          {lastPage > 1 ? (
            <div className='flex items-center justify-end gap-2'>
              <Button
                variant='outline'
                disabled={loading || page <= 1}
                onClick={() => setPage(page - 1)}
              >
                {t('common.previous')}
              </Button>
              <span className='px-2 text-sm tabular-nums'>
                {page} / {lastPage}
              </span>
              <Button
                variant='outline'
                disabled={loading || page >= lastPage}
                onClick={() => setPage(page + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </PageContainer>
  );
}

function getColumns(
  t: Translate,
  canViewInvoice: boolean,
  canSearch: boolean,
  onChanged: () => void
): ColumnDef<DataTableFeatures, SaleRecord>[] {
  return [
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
    {
      accessorKey: 'invoiceNumber',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('sales.invoiceNumber')} />
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t('sales.invoiceNumber'),
        placeholder: t('sales.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    sortableColumn('warehouse', 'sales.warehouse', t),
    sortableColumn('date', 'sales.date', t),
    sortableColumn('customerName', 'sales.customer', t),
    sortableColumn('total', 'sales.total', t, { currency: true }),
    sortableColumn('paid', 'sales.paid', t, { currency: true }),
    sortableColumn('debt', 'sales.debt', t, { currency: true }),
    {
      accessorKey: 'paymentType',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('sales.paymentType')} />
      ),
      meta: { label: t('sales.paymentType') },
      cell: ({ row }) => <PaymentBadge type={row.original.paymentType} />
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <StatusBadge status={row.original.status} />
    },
    {
      accessorKey: 'deliveryStatus',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('sales.deliveryStatus')} />
      ),
      meta: { label: t('sales.deliveryStatus') },
      cell: ({ row }) => <DeliveryBadge status={row.original.deliveryStatus} />
    },
    {
      id: 'actions',
      header: t('customer.actions.title'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) =>
        (canViewInvoice || row.original.canEdit) && (
          <SaleDetailAction item={row.original} onChanged={onChanged} />
        )
    }
  ];
}

function sortableColumn(
  accessorKey: keyof SaleRecord,
  label: TranslationKey,
  t: Translate,
  options?: { currency?: boolean }
): ColumnDef<DataTableFeatures, SaleRecord> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    meta: { label: t(label) },
    cell: options?.currency
      ? ({ cell }) => <CurrencyCell value={cell.getValue<number>()} />
      : undefined
  };
}

function CurrencyCell({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='font-medium tabular-nums'>{formatCurrency(locale, value)}</span>;
}

function PaymentBadge({ type }: { type?: SaleRecord['paymentType'] }) {
  const { t } = useI18n();
  if (!type) return <span className='text-muted-foreground'>—</span>;
  return <Badge variant='outline'>{t(`sales.payment.${type}`)}</Badge>;
}

function StatusBadge({ status }: { status: SaleRecord['status'] }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'completed' ? 'default' : 'secondary'}>
      {t(`sales.status.${status}`)}
    </Badge>
  );
}

function DeliveryBadge({ status }: { status: SaleRecord['deliveryStatus'] }) {
  const { t } = useI18n();
  if (!status) return <span className='text-muted-foreground'>—</span>;
  return (
    <Badge
      variant={
        status === 'delivered' ? 'default' : status === 'canceled' ? 'destructive' : 'secondary'
      }
    >
      {t(`sales.delivery.${status}`)}
    </Badge>
  );
}

interface SalesTableActionsProps {
  table: ReactTable<DataTableFeatures, SaleRecord, unknown>;
  canCreate: boolean;
  canReload: boolean;
  formats: Array<(typeof purchaseExportFormats)[number]>;
  createLabel: string;
  onCreate: () => void;
  onRefresh: () => void;
}

function SalesTableActions({
  table,
  canCreate,
  canReload,
  formats,
  createLabel,
  onCreate,
  onRefresh
}: SalesTableActionsProps) {
  const { locale, t } = useI18n();
  const exportColumns: DataTableExportColumn<SaleRecord>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('sales.invoiceNumber'), getValue: (item) => item.invoiceNumber },
    { label: t('sales.warehouse'), getValue: (item) => item.warehouse },
    { label: t('sales.date'), getValue: (item) => item.date },
    { label: t('sales.customer'), getValue: (item) => item.customerName },
    { label: t('sales.total'), getValue: (item) => item.total },
    { label: t('sales.paid'), getValue: (item) => item.paid },
    { label: t('sales.debt'), getValue: (item) => item.debt }
  ];

  return (
    <DataTableActionGroup>
      {canCreate ? (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {createLabel}
        </Button>
      ) : null}
      {formats.length > 0 && (
        <DataTableExportButtons
          table={table}
          columns={exportColumns}
          fileName='sales-invoices'
          title={t('sales.title')}
          locale={locale}
          labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
          formats={formats}
        />
      )}
      {canReload && (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      )}
    </DataTableActionGroup>
  );
}
