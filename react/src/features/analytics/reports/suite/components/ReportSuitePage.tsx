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
import { parseAsInteger, useQueryState } from 'nuqs';
import { useAccess } from '@core/access/AccessProvider';
import { loadWarehousePage } from '@services/api/warehouse/warehouseApi';
import { getReportSuite } from '@services/api/reports/reportSuiteApi';
import { getListColumnId } from '@shared/hooks/useDataTable';
import { useServerList } from '@shared/hooks/useServerList';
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
import type { ReportSuiteKind } from '@services/api/reports/reportSuiteTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;
type WarehouseFilter = string;
type ReportRow = { id: number } & Record<string, string | number>;

interface ReportColumnConfig {
  key: string;
  label: TranslationKey;
  currency?: boolean;
  searchable?: boolean;
}

interface SummaryConfig {
  key: string;
  label: TranslationKey;
  currency?: boolean;
  aggregate?: 'sum' | 'count';
}

interface SuiteConfig {
  title: TranslationKey;
  filters: 'none' | 'period' | 'defective';
  columns: ReportColumnConfig[];
  summary: SummaryConfig[];
  formats: Array<'csv' | 'excel' | 'pdf' | 'print'>;
}

const configs: Record<ReportSuiteKind, SuiteConfig> = {
  purchases: {
    title: 'reportSuite.purchases.title',
    filters: 'period',
    formats: ['csv', 'excel', 'pdf', 'print'],
    summary: [
      { key: 'netCost', label: 'reportSuite.metric.netCost', currency: true },
      { key: 'orderTotal', label: 'reportSuite.metric.orderTotal', currency: true },
      { key: 'receivedTotal', label: 'reportSuite.metric.receivedTotal', currency: true },
      { key: 'defectiveCost', label: 'reportSuite.metric.defectiveCost', currency: true },
      { key: 'cancelledTotal', label: 'reportSuite.metric.cancelledTotal', currency: true },
      { key: 'returnedTotal', label: 'reportSuite.metric.returnedTotal', currency: true },
      { key: 'productKinds', label: 'reportSuite.metric.productKinds' },
      { key: 'totalQuantity', label: 'reportSuite.metric.totalQuantity' }
    ],
    columns: [
      { key: 'purchaseNumber', label: 'reportSuite.column.purchaseNumber', searchable: true },
      { key: 'date', label: 'reportSuite.column.date' },
      { key: 'warehouse', label: 'reportSuite.column.warehouse' },
      { key: 'supplier', label: 'reportSuite.column.supplier' },
      { key: 'orderTotal', label: 'reportSuite.metric.orderTotal', currency: true },
      { key: 'receivedTotal', label: 'reportSuite.metric.receivedTotal', currency: true },
      { key: 'defectiveCost', label: 'reportSuite.metric.defectiveCost', currency: true },
      { key: 'cancelledTotal', label: 'reportSuite.metric.cancelledTotal', currency: true },
      { key: 'returnedTotal', label: 'reportSuite.metric.returnedTotal', currency: true },
      { key: 'netCost', label: 'reportSuite.metric.netCost', currency: true },
      { key: 'productKinds', label: 'reportSuite.metric.productKinds' },
      { key: 'totalQuantity', label: 'reportSuite.metric.totalQuantity' },
      { key: 'note', label: 'reportSuite.column.notes' }
    ]
  },
  defectiveProducts: {
    title: 'reportSuite.defective.title',
    filters: 'defective',
    formats: ['csv', 'excel', 'pdf', 'print'],
    summary: [
      { key: 'product', label: 'reportSuite.metric.products', aggregate: 'count' },
      { key: 'defectiveQuantity', label: 'reportSuite.metric.defectiveQuantity' },
      { key: 'returnedDefective', label: 'reportSuite.metric.returnedDefective' },
      { key: 'remainingDefective', label: 'reportSuite.metric.remainingDefective' },
      { key: 'defectiveCost', label: 'reportSuite.metric.defectiveCost', currency: true },
      {
        key: 'remainingDefectiveCost',
        label: 'reportSuite.metric.remainingDefectiveCost',
        currency: true
      }
    ],
    columns: [
      { key: 'product', label: 'reportSuite.column.product', searchable: true },
      { key: 'sku', label: 'reportSuite.column.sku' },
      { key: 'warehouse', label: 'reportSuite.column.warehouse' },
      { key: 'defectiveQuantity', label: 'reportSuite.metric.defectiveQuantity' },
      { key: 'returnedDefective', label: 'reportSuite.metric.returnedDefective' },
      { key: 'remainingDefective', label: 'reportSuite.metric.remainingDefective' },
      { key: 'defectiveCost', label: 'reportSuite.metric.defectiveCost', currency: true },
      {
        key: 'remainingDefectiveCost',
        label: 'reportSuite.metric.remainingDefectiveCost',
        currency: true
      }
    ]
  },
  payments: {
    title: 'reportSuite.payments.title',
    filters: 'period',
    formats: ['csv', 'excel', 'pdf', 'print'],
    summary: [{ key: 'total', label: 'reportSuite.metric.total', currency: true }],
    columns: [
      { key: 'invoiceId', label: 'reportSuite.column.invoiceId', searchable: true },
      { key: 'date', label: 'reportSuite.column.date' },
      { key: 'paymentType', label: 'reportSuite.column.paymentType' },
      { key: 'warehouse', label: 'reportSuite.column.warehouse' },
      { key: 'total', label: 'reportSuite.metric.total', currency: true }
    ]
  },
  warehouseStock: {
    title: 'reportSuite.warehouseStock.title',
    filters: 'none',
    formats: ['excel', 'print'],
    summary: [],
    columns: [
      { key: 'product', label: 'reportSuite.column.product', searchable: true },
      { key: 'sku', label: 'reportSuite.column.sku' },
      { key: 'stockWarning', label: 'reportSuite.column.stockWarning' },
      { key: 'warehouse', label: 'reportSuite.column.warehouse' },
      { key: 'attribute', label: 'reportSuite.column.attribute' },
      { key: 'stock', label: 'reportSuite.column.stock' }
    ]
  },
  warehouseSalePrice: {
    title: 'reportSuite.warehouseSalePrice.title',
    filters: 'none',
    formats: ['print'],
    summary: [],
    columns: [
      { key: 'warehouse', label: 'reportSuite.column.warehouse', searchable: true },
      { key: 'productCount', label: 'reportSuite.column.productCount' },
      { key: 'totalValue', label: 'reportSuite.column.totalValue', currency: true }
    ]
  }
};

export function ReportSuitePage({ kind }: { kind: ReportSuiteKind }) {
  const { locale, t } = useI18n();
  const config = configs[kind];
  const [draftWarehouse, setDraftWarehouse] = useState<WarehouseFilter>('all');
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [filters, setFilters] = useState({
    warehouse: 'all' as WarehouseFilter,
    from: '',
    to: '',
    search: ''
  });

  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const { access, canNavigate } = useAccess();
  const sortable = {
    purchases: ['purchaseNumber', 'date', 'orderTotal', 'note'],
    payments: ['invoiceId', 'date', 'paymentType', 'total'],
    defectiveProducts: ['product', 'sku'],
    warehouseStock: ['product', 'sku', 'warehouse', 'stockWarning', 'attribute', 'stock'],
    warehouseSalePrice: ['warehouse', 'productCount', 'totalValue']
  }[kind];
  const columns = getColumns(config.columns, t).map((column) => {
    const id = getListColumnId(column) ?? '';
    const serverColumn = sortable.includes(id);
    const variant =
      id === 'date' ? 'dateRange' : /[Tt]otal|[Cc]ount|stock/.test(id) ? 'number' : 'text';
    return {
      ...column,
      enableSorting: serverColumn,
      enableColumnFilter: serverColumn,
      meta: { ...column.meta, variant }
    } satisfies ColumnDef<DataTableFeatures, ReportRow>;
  });
  const list = useServerList(
    ['report-suite', kind, filters],
    columns,
    (options) => {
      const query = { ...options.query };
      if (kind === 'defectiveProducts' && filters.search && !query.list_filters) {
        query.list_filters = JSON.stringify([
          { id: 'product', operator: 'iLike', value: filters.search },
          { id: 'sku', operator: 'iLike', value: filters.search }
        ]);
        query.list_join = 'or';
      }
      return getReportSuite(kind, {
        ...options,
        query: {
          ...query,
          warehouse: filters.warehouse === 'all' ? undefined : filters.warehouse,
          from_date: filters.from || (filters.to ? '1900-01-01' : undefined),
          to_date: filters.to || (filters.from ? '9999-12-31' : undefined)
        }
      });
    },
    (data) => data.total,
    { pageSize: 10 }
  );

  const rows = useMemo<ReportRow[]>(
    () =>
      (list.data?.items ?? []).map((item) => ({
        id: item.id,
        ...Object.fromEntries(
          Object.entries(item.values).map(([key, value]) => [key, localizeValue(value, t)])
        ),
        ...(item.date ? { date: formatDate(item.date, locale) } : {}),
        ...(item.warehouse ? { warehouse: warehouseLabel(item.warehouse, t) } : {})
      })),
    [list.data, locale, t]
  );

  function applyFilters() {
    if (draftFrom && draftTo && draftFrom > draftTo) {
      toast.error(t('reportSuite.validation.period'));
      return;
    }
    void setPage(1);
    setFilters({
      warehouse: draftWarehouse,
      from: draftFrom,
      to: draftTo,
      search: draftSearch.trim()
    });
  }

  function resetFilters() {
    setDraftWarehouse('all');
    setDraftFrom('');
    setDraftTo('');
    setDraftSearch('');
    void setPage(1);
    setFilters({ warehouse: 'all', from: '', to: '', search: '' });
  }

  const periodLabel = getPeriodLabel(filters.from, filters.to, locale, t);

  return (
    <PageContainer pageTitle={t(config.title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-4'>
        {config.filters !== 'none' ? (
          <ReportFilters
            includeSearch={config.filters === 'defective'}
            branchId={access.branch_id}
            canListWarehouses={canNavigate('warehouses')}
            warehouse={draftWarehouse}
            from={draftFrom}
            to={draftTo}
            search={draftSearch}
            onWarehouseChange={setDraftWarehouse}
            onFromChange={setDraftFrom}
            onToChange={setDraftTo}
            onSearchChange={setDraftSearch}
            onApply={applyFilters}
            onReset={resetFilters}
          />
        ) : null}

        {config.summary.length ? (
          <div className='grid shrink-0 grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6'>
            {config.summary.map((metric, index) => {
              const value =
                metric.aggregate === 'count' ? list.data?.total : list.data?.summary[metric.key];
              return (
                <Card
                  key={metric.key}
                  className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <CardContent className='p-4'>
                    <p className='text-sm text-muted-foreground'>{t(metric.label)}</p>
                    <p className='mt-2 text-xl font-semibold tabular-nums'>
                      {value === undefined
                        ? '?'
                        : metric.currency
                          ? formatCurrency(locale, value)
                          : value}
                    </p>
                    {index === 0 ? (
                      <p className='mt-1 truncate text-xs text-muted-foreground'>{periodLabel}</p>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : null}

        <div className='flex min-h-0 flex-1 flex-col'>
          <DataListTable<ReportRow, ReportActionsProps>
            ariaLabel={t(config.title)}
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
            actionComponent={ReportActions}
            actionProps={{
              title: t(config.title),
              columns: config.columns,
              formats: config.formats
            }}
          />
        </div>
      </div>
    </PageContainer>
  );
}

function ReportFilters({
  includeSearch,
  branchId,
  canListWarehouses,
  warehouse,
  from,
  to,
  search,
  onWarehouseChange,
  onFromChange,
  onToChange,
  onSearchChange,
  onApply,
  onReset
}: {
  includeSearch: boolean;
  branchId: number | null;
  canListWarehouses: boolean;
  warehouse: WarehouseFilter;
  from: string;
  to: string;
  search: string;
  onWarehouseChange: (value: WarehouseFilter) => void;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  return (
    <Card className='shrink-0'>
      <CardHeader className='pb-3'>
        <CardTitle>{t('reportSuite.filter.title')}</CardTitle>
        <CardDescription>{t('reportSuite.filter.description')}</CardDescription>
      </CardHeader>
      <CardContent className='grid gap-3 sm:grid-cols-2 xl:grid-cols-5 xl:items-end'>
        <Field>
          <FieldLabel htmlFor='suite-report-warehouse'>
            {t('reportSuite.column.warehouse')}
          </FieldLabel>
          <LookupCombobox
            id='suite-report-warehouse'
            value={warehouse === 'all' ? '' : warehouse}
            onValueChange={(value) => onWarehouseChange(value || 'all')}
            loadPage={canListWarehouses ? loadWarehousePage : undefined}
            lookupKey={['warehouses', branchId]}
            placeholder={t('reportSuite.warehouse.all')}
            clearable
          />
        </Field>
        <Field>
          <FieldLabel htmlFor='suite-report-from'>{t('reportSuite.filter.from')}</FieldLabel>
          <Input
            id='suite-report-from'
            type='date'
            value={from}
            onChange={(event) => onFromChange(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor='suite-report-to'>{t('reportSuite.filter.to')}</FieldLabel>
          <Input
            id='suite-report-to'
            type='date'
            value={to}
            min={from || undefined}
            onChange={(event) => onToChange(event.target.value)}
          />
        </Field>
        {includeSearch ? (
          <Field>
            <FieldLabel htmlFor='suite-report-search'>{t('reportSuite.filter.product')}</FieldLabel>
            <Input
              id='suite-report-search'
              value={search}
              placeholder={t('reportSuite.filter.productPlaceholder')}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </Field>
        ) : null}
        <div className='grid grid-cols-2 gap-2 sm:col-span-2 xl:col-span-1'>
          <Button onClick={onApply}>
            <Icons.adjustments data-icon='inline-start' />
            {t('reportSuite.filter.apply')}
          </Button>
          <Button variant='outline' onClick={onReset}>
            <Icons.calendar data-icon='inline-start' />
            {t('reportSuite.filter.allPeriods')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function getColumns(
  columns: ReportColumnConfig[],
  t: Translate
): ColumnDef<DataTableFeatures, ReportRow>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    ...columns.map((config): ColumnDef<DataTableFeatures, ReportRow> => ({
      accessorKey: config.key,
      header: ({ column }) => <DataTableColumnHeader column={column} label={t(config.label)} />,
      enableColumnFilter: config.searchable,
      meta: config.searchable
        ? {
            label: t(config.label),
            placeholder: t('reportSuite.search'),
            variant: 'text',
            icon: Icons.search
          }
        : { label: t(config.label) },
      cell: config.currency
        ? ({ cell }) => <CurrencyCell value={Number(cell.getValue())} />
        : undefined
    }))
  ];
}

function CurrencyCell({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='font-medium tabular-nums'>{formatCurrency(locale, value)}</span>;
}

interface ReportActionsProps {
  title: string;
  columns: ReportColumnConfig[];
  formats: Array<'csv' | 'excel' | 'pdf' | 'print'>;
}

function ReportActions({
  table,
  title,
  columns,
  formats
}: ReportActionsProps & { table: ReactTable<DataTableFeatures, ReportRow, unknown> }) {
  const { locale, t } = useI18n();
  const exportColumns: DataTableExportColumn<ReportRow>[] = [
    { label: 'ID', getValue: (item) => item.id },
    ...columns.map((column) => ({
      label: t(column.label),
      getValue: (item: ReportRow) => item[column.key]
    }))
  ];
  return (
    <DataTableActionGroup>
      <DataTableExportButtons
        table={table}
        columns={exportColumns}
        fileName='report'
        title={title}
        locale={locale}
        formats={formats}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
    </DataTableActionGroup>
  );
}

function warehouseLabel(value: string, t: Translate): string {
  return value === 'central' || value === 'default' ? t(`reportSuite.warehouse.${value}`) : value;
}

function localizeValue(value: string | number, t: Translate) {
  return typeof value === 'string' && value.startsWith('@')
    ? t(value.slice(1) as TranslationKey)
    : value;
}

function formatDate(date: string, locale: 'az' | 'en' | 'ru') {
  return new Intl.DateTimeFormat(localeTags[locale], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(`${date}T00:00:00`));
}

function getPeriodLabel(from: string, to: string, locale: 'az' | 'en' | 'ru', t: Translate) {
  if (!from && !to) return t('reportSuite.filter.allTime');
  return `${from ? formatDate(from, locale) : '…'} — ${to ? formatDate(to, locale) : '…'}`;
}
