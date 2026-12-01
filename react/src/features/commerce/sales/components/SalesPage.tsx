'use client';

import { useState } from 'react';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { createSale, getSaleOptions, getSales } from '@services/api/sales/salesApi';
import { isPosConfigured } from '@services/api/pos/posClient';
import type { SaleInput, SaleOptions, SaleRecord, SalesResponse } from '@services/api/sales/salesTypes';
import { SalesCheckoutDialog } from './SalesCheckoutDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function SalesPage({ data }: { data: SalesResponse }) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [saleOptions, setSaleOptions] = useState<SaleOptions | null>(null);

  async function openCheckout() {
    if (isPosConfigured()) {
      try { setSaleOptions(await getSaleOptions()); }
      catch (error) { toast.error(error instanceof Error ? error.message : String(error)); return; }
    }
    setCheckoutOpen(true);
  }

  async function refresh() {
    const response = await getSales();
    setItems(response.items);
    toast.success(t('sales.refreshed'));
  }

  async function save(values: SaleInput) {
    const response = await createSale(values);
    setItems(response.items);
    setCheckoutOpen(false);
    toast.success(t('sales.created'));
  }

  return (
    <PageContainer pageTitle={t('sales.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<SaleRecord, Omit<SalesTableActionsProps, 'table'>>
          ariaLabel={t('sales.title')}
          fillRows
          options={{
            data: items,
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
          actionProps={{ onCreate: openCheckout, onRefresh: refresh }}
        />
      </div>
      {checkoutOpen ? (
        <SalesCheckoutDialog open={checkoutOpen} onOpenChange={setCheckoutOpen} onSave={save} options={saleOptions} />
      ) : null}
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

function PaymentBadge({ type }: { type: SaleRecord['paymentType'] }) {
  const { t } = useI18n();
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
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>{t('customer.actions.title')}</DropdownMenuLabel>
        <DropdownMenuItem
          onClick={() => toast.info(t('sales.details', { invoice: item.invoiceNumber }))}
        >
          <Icons.eye />
          {t('customer.actions.view')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface SalesTableActionsProps {
  table: ReactTable<DataTableFeatures, SaleRecord, unknown>;
  onCreate: () => void;
  onRefresh: () => void;
}

function SalesTableActions({ table, onCreate, onRefresh }: SalesTableActionsProps) {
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
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('sales.newSale')}
      </Button>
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
