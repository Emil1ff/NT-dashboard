'use client';

import { useEffect, useMemo, useState } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { formatCurrency, formatNumber, type Locale, type TranslationKey } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useListRequest } from '@shared/hooks/useListRequest';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { Skeleton } from '@shared/components/ui/Skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { Tabs, TabsList, TabsTrigger } from '@shared/components/ui/Tabs';
import {
  downloadCashReport,
  getCashReport,
  printCashReport,
  type CashReportData,
  type CashReportExport,
  type CashReportFilterName,
  type CashReportFilterOption,
  type CashReportSelection,
  type CashReportTab
} from '@services/api/accounting/cashReportApi';

type ReportRow = CashReportData['transactions'][number];

const columnLabels = {
  date: 'reportSuite.column.date',
  type: 'cashReport.column.type',
  reference: 'cashReport.column.reference',
  party: 'cashReport.column.party',
  payment_types: 'sales.paymentType',
  cash_inflow: 'cashReport.metric.cash_inflow',
  non_cash_inflow: 'cashReport.column.nonCashInflow',
  non_cash_receivable_collections: 'cashReport.column.nonCashCollection',
  recognized_revenue: 'cashReport.metric.recognized_revenue',
  cogs: 'cashReport.metric.cogs',
  gross_profit: 'cashReport.metric.gross_profit',
  net_profit: 'cashReport.metric.net_profit',
  receivable_increase: 'cashReport.column.receivableIncrease',
  receivable_decrease: 'cashReport.column.receivableDecrease'
} as const satisfies Record<string, TranslationKey>;

const metrics = [
  'opening_cash_balance',
  'closing_cash_balance',
  'net_cash_movement',
  'net_total_movement',
  'cash_inflow',
  'recognized_revenue',
  'cogs',
  'gross_profit_cash_view',
  'gross_profit',
  'net_profit_cash_view',
  'net_profit',
  'outstanding_receivable',
  'bad_debt_allowance',
  'net_receivable_after_allowance',
  'outstanding_liabilities'
] as const;

const tabLabels: Record<CashReportTab, TranslationKey> = {
  cash_method: 'cashReport.cashBasis',
  accounting_method: 'cashReport.accountingBasis'
};

const reportFilters = {
  cashier_id: 'cashierShift.cashier',
  cashier_shift_id: 'cashReport.filter.shift',
  record_type: 'cashReport.column.type'
} as const satisfies Record<CashReportFilterName, TranslationKey>;
const filterNames = Object.keys(reportFilters) as CashReportFilterName[];

const downloadOptions: { format: CashReportExport; label: string }[] = [
  { format: 'csv', label: 'CSV' },
  { format: 'xlsx', label: 'Excel' },
  { format: 'pdf', label: 'PDF' }
];

function reportColumns(keys: string[], locale: Locale, t: ReturnType<typeof useI18n>['t']) {
  return keys.flatMap((rawKey): ColumnDef<DataTableFeatures, ReportRow>[] => {
    const key = rawKey as keyof typeof columnLabels;
    if (!Object.hasOwn(columnLabels, key)) return [];
    const label = t(columnLabels[key]);
    return [
      {
        id: key,
        accessorKey: key,
        header: ({ column }) => <DataTableColumnHeader column={column} label={label} />,
        meta: {
          label,
          variant:
            key === 'date'
              ? 'dateRange'
              : ['type', 'reference', 'party', 'payment_types'].includes(key)
                ? 'text'
                : 'number'
        },
        enableColumnFilter: true,
        cell: ({ row }) => {
          const value = row.original[key];
          return typeof value === 'number' ? (
            <span className='whitespace-nowrap tabular-nums'>{formatCurrency(locale, value)}</span>
          ) : (
            value || '—'
          );
        }
      }
    ];
  });
}

export function CashReportPage() {
  const { locale, t } = useI18n();
  const { access } = useAccess();
  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const {
    page = 1,
    perPage = 20,
    query: tableQuery
  } = useListRequest(reportColumns(Object.keys(columnLabels), locale, t), 20);
  const [tab, setTab] = useState<CashReportTab>();
  const [selection, setSelection] = useState<CashReportSelection>({});
  const [fromDate, setFromDate] = useState<string>();
  const [toDate, setToDate] = useState<string>();
  const [period, setPeriod] = useState<{ from?: string; to?: string; all?: true }>({});
  const [revision, setRevision] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState<{
    key: string;
    access: typeof access;
    data?: CashReportData;
    error?: string;
  }>();
  const query = useMemo(
    () => ({
      tab,
      locale,
      ...selection,
      from_date: period.from,
      to_date: period.to,
      report_period: period.all ? ('all' as const) : undefined
    }),
    [tab, locale, period, selection]
  );
  const { list_sort, list_filters, list_join } = tableQuery ?? {};
  const request = useMemo(
    () => ({ ...query, list_sort, list_filters, list_join, page, per_page: perPage }),
    [query, list_sort, list_filters, list_join, page, perPage]
  );
  const requestKey = JSON.stringify([request, revision]);
  const loading = result?.key !== requestKey || result.access !== access;
  const report = result?.access === access ? result.data : undefined;
  const error = loading ? undefined : result?.error;

  useEffect(() => {
    const controller = new AbortController();
    void getCashReport(request, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, access, data });
      },
      (reason: unknown) => {
        if (!controller.signal.aborted)
          setResult((previous) => ({
            key: requestKey,
            access,
            data: previous?.access === access ? previous.data : undefined,
            error: reason instanceof Error ? reason.message : String(reason)
          }));
      }
    );
    return () => controller.abort();
  }, [access, request, requestKey]);

  useEffect(() => {
    if (!loading && !error && report && page > report.last_page) void setPage(report.last_page);
  }, [error, loading, page, report, setPage]);
  const columns = useMemo(
    () => reportColumns(report?.columns ?? [], locale, t),
    [report?.columns, locale, t]
  );

  const cards = metrics.flatMap((metric) => {
    const card = report?.summary_cards.find(({ label }) => label === metric);
    return card ? [{ metric, amount: card.value }] : [];
  });
  const selectedTab = tab ?? report?.active_tab;
  const start = fromDate ?? report?.filters.from_date ?? '';
  const end = toDate ?? report?.filters.to_date ?? '';

  function setRange(all = false) {
    setPeriod(all ? { all: true } : { from: start || undefined, to: end || undefined });
    if (all) {
      setFromDate('');
      setToDate('');
    }
    void setPage(1);
  }

  function changeFilter(name: CashReportFilterName, value: string) {
    setSelection((current) => ({
      ...current,
      [name]: value || undefined,
      ...(name === 'cashier_id' ? { cashier_shift_id: undefined } : {})
    }));
    void setPage(1);
  }

  async function exportReport(format: CashReportExport | 'print') {
    setExporting(true);
    try {
      const exportQuery = { ...query, ...tableQuery, tab: selectedTab };
      if (format === 'print') {
        await printCashReport(exportQuery, t('navigation.Kassa hesabatı'));
      } else {
        await downloadCashReport(format, exportQuery);
      }
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      setExporting(false);
    }
  }

  // page-convention: interaction-form for report filters.
  return (
    <PageContainer
      pageTitle={t('navigation.Kassa hesabatı')}
      pageHeaderAction={
        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            disabled={loading}
            onClick={() => setRevision((value) => value + 1)}
          >
            <Icons.refresh data-icon='inline-start' />
            {t('customer.toolbar.refresh')}
          </Button>
          {report?.can_export ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant='outline' disabled={loading || exporting || Boolean(error)} />
                }
              >
                <Icons.download data-icon='inline-start' />
                {t('cashReport.export')}
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                {downloadOptions.map(({ format, label }) => (
                  <DropdownMenuItem key={format} onClick={() => void exportReport(format)}>
                    {label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onClick={() => void exportReport('print')}>
                  {t('customer.toolbar.print')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      }
    >
      <div className='flex min-w-0 flex-1 flex-col gap-4 pb-4'>
        {report ? (
          <Card className='gap-2 py-3'>
            <CardContent className='flex flex-wrap items-end justify-between gap-4'>
              <Tabs
                value={selectedTab}
                onValueChange={(value) => {
                  if (value === 'cash_method' || value === 'accounting_method') {
                    setTab(value);
                    setSelection({});
                    void setPage(1);
                  }
                }}
              >
                <TabsList>
                  {report.available_tabs.map((method) => (
                    <TabsTrigger key={method} value={method} className='px-3'>
                      {t(tabLabels[method])}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              {report.can_filter_dates ? (
                <form
                  className='grid w-full grid-cols-2 items-end gap-2 sm:flex sm:w-auto sm:flex-wrap'
                  onSubmit={(event) => {
                    event.preventDefault();
                    setRange();
                  }}
                >
                  <Field className='min-w-0 gap-1 sm:w-auto'>
                    <FieldLabel htmlFor='cash-report-from'>{t('expenseReport.from')}</FieldLabel>
                    <Input
                      id='cash-report-from'
                      type='date'
                      value={start}
                      max={end || undefined}
                      onChange={(event) => setFromDate(event.target.value)}
                    />
                  </Field>
                  <Field className='min-w-0 gap-1 sm:w-auto'>
                    <FieldLabel htmlFor='cash-report-to'>{t('expenseReport.to')}</FieldLabel>
                    <Input
                      id='cash-report-to'
                      type='date'
                      value={end}
                      min={start || undefined}
                      onChange={(event) => setToDate(event.target.value)}
                    />
                  </Field>
                  <Button type='submit' disabled={loading}>
                    {t('common.apply')}
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    disabled={loading || period.all}
                    onClick={() => setRange(true)}
                  >
                    {t('cashReport.allPeriods')}
                  </Button>
                </form>
              ) : null}
            </CardContent>
            {filterNames.some((name) => report.filter_options?.[name] !== undefined) && (
              <CardContent className='flex flex-wrap items-end gap-3 border-t pt-3'>
                {filterNames.map((name) => {
                  const choices = report.filter_options?.[name];
                  return (
                    choices && (
                      <CashReportSelect
                        key={name}
                        name={name}
                        label={t(reportFilters[name])}
                        clearLabel={t('cashReport.filter.all')}
                        choices={choices}
                        value={String(report.filters[name] ?? '')}
                        disabled={loading}
                        onChange={(value) => changeFilter(name, value)}
                      />
                    )
                  );
                })}
              </CardContent>
            )}
          </Card>
        ) : null}
        {loading && !report ? (
          <div aria-hidden='true' className='grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4'>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className='h-21 rounded-xl' />
            ))}
          </div>
        ) : null}
        {cards.length > 0 && !loading && !error ? (
          <dl className='grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4'>
            {cards.map(({ metric, amount }) => (
              <div key={metric} className='min-w-0 rounded-xl border bg-card px-3 py-3 sm:px-4'>
                <dt className='text-sm text-muted-foreground'>
                  {t(`cashReport.metric.${metric}`)}
                </dt>
                <dd className='mt-1 text-lg font-semibold tabular-nums sm:text-xl'>
                  {formatCurrency(locale, amount)}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        <section className='flex min-w-0 flex-1 flex-col gap-3 md:min-h-96'>
          <div className='flex items-center justify-between gap-2'>
            <h2 className='font-semibold'>{t('cashReport.transactions')}</h2>
            {report && !loading && !error ? (
              <span className='text-sm text-muted-foreground'>
                {t('cashReport.count', { count: formatNumber(locale, report.total) })}
              </span>
            ) : null}
          </div>
          <DataListTable<ReportRow>
            ariaLabel={t('cashReport.transactions')}
            loading={loading}
            error={error}
            onRetry={() => setRevision((value) => value + 1)}
            options={{
              data: report?.transactions ?? [],
              columns,
              mode: 'server',
              pageCount: report?.last_page ?? 1,
              initialState: {
                pagination: { pageIndex: 0, pageSize: 20 }
              }
            }}
          />
        </section>
      </div>
    </PageContainer>
  );
}

function CashReportSelect({
  name,
  label,
  clearLabel,
  choices,
  value,
  disabled,
  onChange
}: {
  name: CashReportFilterName;
  label: string;
  clearLabel: string;
  choices: CashReportFilterOption[];
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = 'cash-report-' + name;
  return (
    <Field className='w-full min-w-0 gap-1 sm:w-52'>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next ?? '')}
        items={[{ value: '', label: clearLabel }, ...choices]}
      >
        <SelectTrigger id={id} className='w-full'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value=''>{clearLabel}</SelectItem>
          {choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
