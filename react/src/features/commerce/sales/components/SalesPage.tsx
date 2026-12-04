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
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { SaleDetailAction } from './SaleDetailAction';
import { getSales, getSalesWarehouseNames } from '@services/api/sales/salesApi';
import type { SaleRecord } from '@services/api/sales/salesTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function SalesPage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const navigate = useNavigate();
  const canCreate = can('invoice_create_edit.create');
  const canListWarehouses = can('warehouses.list');
  const [items, setItems] = useState<SaleRecord[]>([]);
  const [warehouseNames, setWarehouseNames] = useState<Map<number, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(
    async (announce = false) => {
      setLoading(true);
      setError('');
      try {
        const response = await getSales();
        setItems(response.items);
        if (announce) toast.success(t('sales.refreshed'));
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setLoading(false);
      }
    },
    [t]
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
  const openCashier = () => navigate('/dashboard/accounting/sales/create');

  return (
    <PageContainer
      pageTitle={t('sales.title')}
      scrollMode='contained'
      pageHeaderAction={
        canCreate && (loading || error) ? (
          <Button onClick={openCashier}>
            <Icons.add data-icon='inline-start' />
            {t('sales.newSale')}
          </Button>
        ) : undefined
      }
    >
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<SaleRecord, Omit<SalesTableActionsProps, 'table'>>
          ariaLabel={t('sales.title')}
          loading={loading}
          error={error}
          onRetry={() => void load()}
          fillRows
          options={{
            data: rows,
            columns: getColumns(t),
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
            onCreate: openCashier,
            onRefresh: () => void load(true)
          }}
        />
      </div>
    </PageContainer>
  );
}

function getColumns(t: Translate): ColumnDef<DataTableFeatures, SaleRecord>[] {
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
      enableColumnFilter: true,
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
      cell: ({ row }) => <SaleRowActions item={row.original} />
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
  return (
    <Badge variant={status === 'delivered' ? 'default' : 'secondary'}>
      {t(`sales.delivery.${status}`)}
    </Badge>
  );
}

function SaleRowActions({ item }: { item: SaleRecord }) {
  return <SaleDetailAction item={item} />;
}

interface SalesTableActionsProps {
  table: ReactTable<DataTableFeatures, SaleRecord, unknown>;
  canCreate: boolean;
  onCreate: () => void;
  onRefresh: () => void;
}

function SalesTableActions({ table, canCreate, onCreate, onRefresh }: SalesTableActionsProps) {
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
          {t('sales.newSale')}
        </Button>
      ) : null}
      <DataTableExportButtons
        table={table}
        columns={exportColumns}
        fileName='sales-invoices'
        title={t('sales.title')}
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
