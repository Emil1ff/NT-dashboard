'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, localeTags, type TranslationKey } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Button } from '@shared/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type {
  SalesReportResponse,
  SalesReportWarehouse
} from '@services/api/reports/salesReportTypes';
import { isPosConfigured } from '@services/api/pos/posClient';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;
type WarehouseFilter = SalesReportWarehouse | 'all';

interface SalesReportRow {
  id: number;
  invoiceId: string;
  date: string;
  warehouse: string;
  customer: string;
  purchasePrice: number;
  tax: number;
  discount: number;
  total: number;
  paid: number;
  debt: number;
}

const warehouseKeys: Record<string, TranslationKey> = {
  central: 'salesReport.warehouse.central',
  branch28May: 'salesReport.warehouse.branch28May'
};

export function SalesReportPage({ data }: { data: SalesReportResponse }) {
  const { locale, t } = useI18n();
  const warehouses = Array.from(new Set(data.items.map((item) => item.warehouse).filter(Boolean)));
  const [draftWarehouse, setDraftWarehouse] = useState<WarehouseFilter>('all');
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [filters, setFilters] = useState<{
    warehouse: WarehouseFilter;
    from: string;
    to: string;
  }>({ warehouse: 'all', from: '', to: '' });

  const filteredItems = useMemo(
    () =>
      data.items.filter(
        (item) =>
          (filters.warehouse === 'all' || item.warehouse === filters.warehouse) &&
          (!filters.from || item.date >= filters.from) &&
          (!filters.to || item.date <= filters.to)
      ),
    [data.items, filters]
  );

  const rows = useMemo<SalesReportRow[]>(
    () =>
      filteredItems.map((item) => ({
        id: item.id,
        invoiceId: item.invoiceId,
        date: formatReportDate(item.date, locale),
        warehouse: warehouseKeys[item.warehouse] ? t(warehouseKeys[item.warehouse]) : item.warehouse,
        customer: item.customer,
        purchasePrice: item.purchasePrice,
        tax: item.tax,
        discount: item.discount,
        total: item.total,
        paid: item.paid,
        debt: item.debt
      })),
    [filteredItems, locale, t]
  );

  const totals = filteredItems.reduce(
    (summary, item) => ({
      total: summary.total + item.total,
      returned: summary.returned + item.returned,
      paid: summary.paid + item.paid,
      debt: summary.debt + item.debt
    }),
    { total: 0, returned: 0, paid: 0, debt: 0 }
  );

  function applyFilters() {
    if (draftFrom && draftTo && draftFrom > draftTo) {
      toast.error(t('salesReport.validation.period'));
      return;
    }
    setFilters({ warehouse: draftWarehouse, from: draftFrom, to: draftTo });
  }

  function showAllPeriods() {
    setDraftWarehouse('all');
    setDraftFrom('');
    setDraftTo('');
    setFilters({ warehouse: 'all', from: '', to: '' });
  }

  const periodLabel = getPeriodLabel(filters.from, filters.to, locale, t);

  return (
    <PageContainer pageTitle={t('salesReport.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-4'>
        <Card className='shrink-0 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'>
          <CardHeader className='pb-3'>
            <CardTitle>{t('salesReport.filter.title')}</CardTitle>
            <CardDescription>{t('salesReport.filter.description')}</CardDescription>
          </CardHeader>
          <CardContent className='grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto] xl:items-end'>
            <Field>
              <FieldLabel>{t('salesReport.warehouse')}</FieldLabel>
              <Select
                value={draftWarehouse}
                onValueChange={(value) => setDraftWarehouse((value ?? 'all') as WarehouseFilter)}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue>{getWarehouseLabel(draftWarehouse, t)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value='all'>{t('salesReport.warehouse.all')}</SelectItem>
                    {warehouses.map((warehouse) => (
                      <SelectItem key={warehouse} value={warehouse}>{getWarehouseLabel(warehouse, t)}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor='sales-report-from'>{t('salesReport.from')}</FieldLabel>
              <Input
                id='sales-report-from'
                type='date'
                value={draftFrom}
                onChange={(event) => setDraftFrom(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='sales-report-to'>{t('salesReport.to')}</FieldLabel>
              <Input
                id='sales-report-to'
                type='date'
                value={draftTo}
                min={draftFrom || undefined}
                onChange={(event) => setDraftTo(event.target.value)}
              />
            </Field>
            <Button onClick={applyFilters}>
              <Icons.adjustments data-icon='inline-start' />
              {t('salesReport.generate')}
            </Button>
            <Button variant='outline' onClick={showAllPeriods}>
              <Icons.calendar data-icon='inline-start' />
              {t('salesReport.allPeriods')}
            </Button>
          </CardContent>
        </Card>

        <div className='grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-5'>
          <SummaryCard
            label={t('salesReport.summary.total')}
            value={totals.total}
            caption={periodLabel}
            icon={Icons.accounting}
          />
          <SummaryCard
            label={t('salesReport.summary.returns')}
            value={totals.returned}
            icon={Icons.salesReturn}
          />
          <SummaryCard
            label={t('salesReport.summary.net')}
            value={totals.total - totals.returned}
            icon={Icons.trendingUp}
          />
          <SummaryCard
            label={t('salesReport.summary.paid')}
            value={totals.paid}
            icon={Icons.creditCard}
          />
          <SummaryCard
            className='col-span-2 lg:col-span-1'
            label={t('salesReport.summary.debt')}
            value={totals.debt}
            icon={Icons.trendingDown}
          />
        </div>

        <div className='flex min-h-0 flex-1 flex-col'>
          <DataListTable<SalesReportRow, object>
            ariaLabel={t('salesReport.title')}
            fillRows
            options={{
              data: rows,
              columns: getColumns(t),
              mode: 'client',
              shallow: true,
              debounceMs: 300,
              initialState: { pagination: { pageIndex: 0, pageSize: 10 } }
            }}
            actionComponent={SalesReportActions}
          />
        </div>
      </div>
    </PageContainer>
  );
}

function SummaryCard({
  label,
  value,
  caption,
  icon: Icon,
  className
}: {
  label: string;
  value: number;
  caption?: string;
  icon: typeof Icons.accounting;
  className?: string;
}) {
  const { locale } = useI18n();
  return (
    <Card className={className}>
      <CardContent className='flex items-start justify-between gap-3 p-4'>
        <div className='min-w-0'>
          <p className='text-sm text-muted-foreground'>{label}</p>
          <p className='mt-2 text-xl font-semibold tracking-tight tabular-nums'>
            {formatCurrency(locale, value)}
          </p>
          {caption ? (
            <p className='mt-1 truncate text-xs text-muted-foreground'>{caption}</p>
          ) : null}
        </div>
        <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
          <Icon className='size-4' />
        </span>
      </CardContent>
    </Card>
  );
}

function getColumns(t: Translate): ColumnDef<DataTableFeatures, SalesReportRow>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ cell }) => (
        <span className='text-muted-foreground tabular-nums'>{cell.getValue<number>()}</span>
      )
    },
    {
      ...reportColumn('invoiceId', 'salesReport.invoiceId', t),
      enableColumnFilter: true,
      meta: {
        label: t('salesReport.invoiceId'),
        placeholder: t('salesReport.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    reportColumn('date', 'sales.date', t),
    reportColumn('warehouse', 'sales.warehouse', t),
    reportColumn('customer', 'sales.customer', t),
    ...(!isPosConfigured() ? [currencyColumn('purchasePrice', 'salesReport.purchasePrice', t)] : []),
    currencyColumn('tax', 'salesReport.tax', t),
    currencyColumn('discount', 'sales.discount', t),
    currencyColumn('total', 'sales.total', t),
    currencyColumn('paid', 'sales.paid', t),
    currencyColumn('debt', 'sales.debt', t)
  ];
}

function reportColumn(
  accessorKey: keyof SalesReportRow,
  label: TranslationKey,
  t: Translate
): ColumnDef<DataTableFeatures, SalesReportRow> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    meta: { label: t(label) }
  };
}

function currencyColumn(
  accessorKey: keyof SalesReportRow,
  label: TranslationKey,
  t: Translate
): ColumnDef<DataTableFeatures, SalesReportRow> {
  return {
    ...reportColumn(accessorKey, label, t),
    cell: ({ cell }) => <CurrencyCell value={cell.getValue<number>()} />
  };
}

function CurrencyCell({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='font-medium tabular-nums'>{formatCurrency(locale, value)}</span>;
}

function SalesReportActions({
  table
}: {
  table: ReactTable<DataTableFeatures, SalesReportRow, unknown>;
}) {
  const { locale, t } = useI18n();
  const columns: DataTableExportColumn<SalesReportRow>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('salesReport.invoiceId'), getValue: (item) => item.invoiceId },
    { label: t('sales.date'), getValue: (item) => item.date },
    { label: t('sales.warehouse'), getValue: (item) => item.warehouse },
    { label: t('sales.customer'), getValue: (item) => item.customer },
    ...(!isPosConfigured() ? [{ label: t('salesReport.purchasePrice'), getValue: (item: SalesReportRow) => item.purchasePrice }] : []),
    { label: t('salesReport.tax'), getValue: (item) => item.tax },
    { label: t('sales.discount'), getValue: (item) => item.discount },
    { label: t('sales.total'), getValue: (item) => item.total },
    { label: t('sales.paid'), getValue: (item) => item.paid },
    { label: t('sales.debt'), getValue: (item) => item.debt }
  ];

  return (
    <DataTableActionGroup>
      <DataTableExportButtons
        table={table}
        columns={columns}
        fileName='sales-report'
        title={t('salesReport.title')}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
    </DataTableActionGroup>
  );
}

function getWarehouseLabel(value: WarehouseFilter, t: Translate) {
  return value === 'all' ? t('salesReport.warehouse.all') : warehouseKeys[value] ? t(warehouseKeys[value]) : value;
}

function formatReportDate(date: string, locale: 'az' | 'en' | 'ru') {
  return new Intl.DateTimeFormat(localeTags[locale], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(`${date}T00:00:00`));
}

function getPeriodLabel(from: string, to: string, locale: 'az' | 'en' | 'ru', t: Translate) {
  if (!from && !to) return t('salesReport.allTime');
  const fromLabel = from ? formatReportDate(from, locale) : '…';
  const toLabel = to ? formatReportDate(to, locale) : '…';
  return `${fromLabel} — ${toLabel}`;
}
