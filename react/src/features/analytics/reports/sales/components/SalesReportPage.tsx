'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { purchaseExportFormats } from '@core/access/accessConfig';
import { formatCurrency, localeTags, type TranslationKey } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { parseAsInteger, useQueryState } from 'nuqs';
import { useServerList } from '@shared/hooks/useServerList';
import { getSalesReport } from '@services/api/reports/salesReportApi';
import { loadWarehousePage } from '@services/api/warehouse/warehouseApi';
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
import { LookupCombobox } from '@shared/components/forms/LookupCombobox';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { SalesReportWarehouse } from '@services/api/reports/salesReportTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;
type WarehouseFilter = SalesReportWarehouse | 'all';

interface SalesReportRow {
  id: number;
  invoiceId: string;
  date: string;
  warehouse: string;
  customer: string;
  tax: number;
  discount: number;
  total: number;
  paid: number;
  debt: number;
}

export function SalesReportPage() {
  const { locale, t } = useI18n();
  const { access, canNavigate } = useAccess();
  const [draftWarehouse, setDraftWarehouse] = useState<WarehouseFilter>('all');
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [filters, setFilters] = useState<{
    warehouse: WarehouseFilter;
    from: string;
    to: string;
  }>({ warehouse: 'all', from: '', to: '' });

  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const columns = getColumns(t).map((column) =>
    'accessorKey' in column &&
    ['invoiceId', 'date', 'tax', 'discount', 'total'].includes(String(column.accessorKey))
      ? column
      : { ...column, enableSorting: false }
  );
  const list = useServerList(
    ['salesReport', filters],
    columns,
    (options) =>
      getSalesReport({
        ...options,
        query: {
          ...options.query,
          warehouse: filters.warehouse === 'all' ? undefined : filters.warehouse,
          from_date: filters.from || (filters.to ? '1900-01-01' : undefined),
          to_date: filters.to || (filters.from ? '9999-12-31' : undefined)
        }
      }),
    (data) => data.total,
    { pageSize: 10 }
  );

  const rows = useMemo<SalesReportRow[]>(
    () =>
      (list.data?.items ?? []).map((item) => ({
        id: item.id,
        invoiceId: item.invoiceId,
        date: formatReportDate(item.date, locale),
        warehouse: item.warehouse,
        customer: item.customer,
        tax: item.tax,
        discount: item.discount,
        total: item.total,
        paid: item.paid,
        debt: item.debt
      })),
    [list.data, locale]
  );

  const totals = list.data?.summary ?? { total: 0, returned: 0, paid: 0, debt: 0 };

  function applyFilters() {
    if (draftFrom && draftTo && draftFrom > draftTo) {
      toast.error(t('salesReport.validation.period'));
      return;
    }
    void setPage(1);
    setFilters({ warehouse: draftWarehouse, from: draftFrom, to: draftTo });
  }

  function showAllPeriods() {
    setDraftWarehouse('all');
    setDraftFrom('');
    setDraftTo('');
    void setPage(1);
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
              <FieldLabel htmlFor='sales-report-warehouse'>{t('salesReport.warehouse')}</FieldLabel>
              <LookupCombobox
                id='sales-report-warehouse'
                value={draftWarehouse === 'all' ? '' : draftWarehouse}
                onValueChange={(value) => setDraftWarehouse((value || 'all') as WarehouseFilter)}
                loadPage={canNavigate('warehouses') ? loadWarehousePage : undefined}
                lookupKey={['warehouses', access.branch_id]}
                placeholder={t('salesReport.warehouse.all')}
                clearable
              />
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
            loading={list.loading}
            error={list.error}
            onRetry={() => void list.refresh().catch(() => undefined)}
            options={{
              data: rows,
              columns,
              mode: 'server',
              pageCount: list.pageCount,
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
  const { can } = useAccess();
  const formats = purchaseExportFormats.filter((format) =>
    can(format === 'print' ? 'sales_reports.print.view' : 'sales_reports.export')
  );
  if (!formats.length) return null;
  const columns: DataTableExportColumn<SalesReportRow>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('salesReport.invoiceId'), getValue: (item) => item.invoiceId },
    { label: t('sales.date'), getValue: (item) => item.date },
    { label: t('sales.warehouse'), getValue: (item) => item.warehouse },
    { label: t('sales.customer'), getValue: (item) => item.customer },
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
        formats={formats}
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
