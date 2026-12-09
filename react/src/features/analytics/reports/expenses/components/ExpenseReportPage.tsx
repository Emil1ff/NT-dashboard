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
import { getExpenseReport } from '@services/api/reports/expenseReportApi';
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
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface ExpenseReportRow {
  id: number;
  date: string;
  description: string;
  category: string;
  total: number;
  note: string;
}

const descriptionKeys: Record<string, TranslationKey> = {
  officeSupplies: 'expenseReport.description.officeSupplies',
  electricity: 'expenseReport.description.electricity',
  delivery: 'expenseReport.description.delivery',
  advertising: 'expenseReport.description.advertising',
  equipment: 'expenseReport.description.equipment'
};

const categoryKeys: Record<string, TranslationKey> = {
  office: 'expenseReport.category.office',
  utilities: 'expenseReport.category.utilities',
  logistics: 'expenseReport.category.logistics',
  marketing: 'expenseReport.category.marketing',
  maintenance: 'expenseReport.category.maintenance'
};

const noteKeys: Record<string, TranslationKey> = {
  monthly: 'expenseReport.note.monthly',
  invoice: 'expenseReport.note.invoice',
  campaign: 'expenseReport.note.campaign',
  service: 'expenseReport.note.service'
};

export function ExpenseReportPage() {
  const { locale, t } = useI18n();
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [period, setPeriod] = useState({ from: '', to: '' });

  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const columns = getColumns(t).map((column) =>
    'accessorKey' in column &&
    ['description', 'date', 'note', 'total'].includes(String(column.accessorKey))
      ? column
      : { ...column, enableSorting: false }
  );
  const list = useServerList(
    ['expenseReport', period],
    columns,
    (options) =>
      getExpenseReport({
        ...options,
        query: {
          ...options.query,
          from_date: period.from || (period.to ? '1900-01-01' : undefined),
          to_date: period.to || (period.from ? '9999-12-31' : undefined)
        }
      }),
    (data) => data.total,
    { pageSize: 10 }
  );

  const rows = useMemo<ExpenseReportRow[]>(
    () =>
      (list.data?.items ?? []).map((item) => ({
        id: item.id,
        date: new Intl.DateTimeFormat(localeTags[locale], {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        }).format(new Date(`${item.date}T00:00:00`)),
        description: descriptionKeys[item.description]
          ? t(descriptionKeys[item.description])
          : item.description,
        category: categoryKeys[item.category] ? t(categoryKeys[item.category]) : item.category,
        total: item.total,
        note: noteKeys[item.note] ? t(noteKeys[item.note]) : item.note
      })),
    [list.data, locale, t]
  );

  const total = list.data?.summary ?? 0;
  const periodLabel = getPeriodLabel(period.from, period.to, locale, t);

  function applyPeriod() {
    if (draftFrom && draftTo && draftFrom > draftTo) {
      toast.error(t('expenseReport.validation.period'));
      return;
    }
    void setPage(1);
    setPeriod({ from: draftFrom, to: draftTo });
  }

  function showAllPeriods() {
    setDraftFrom('');
    setDraftTo('');
    void setPage(1);
    setPeriod({ from: '', to: '' });
  }

  return (
    <PageContainer pageTitle={t('expenseReport.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-4'>
        <div className='grid shrink-0 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]'>
          <Card className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'>
            <CardHeader className='pb-3'>
              <CardTitle>{t('expenseReport.filter.title')}</CardTitle>
              <CardDescription>{t('expenseReport.filter.description')}</CardDescription>
            </CardHeader>
            <CardContent className='grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] xl:items-end'>
              <Field>
                <FieldLabel htmlFor='expense-report-from'>{t('expenseReport.from')}</FieldLabel>
                <Input
                  id='expense-report-from'
                  type='date'
                  value={draftFrom}
                  onChange={(event) => setDraftFrom(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor='expense-report-to'>{t('expenseReport.to')}</FieldLabel>
                <Input
                  id='expense-report-to'
                  type='date'
                  value={draftTo}
                  min={draftFrom || undefined}
                  onChange={(event) => setDraftTo(event.target.value)}
                />
              </Field>
              <Button onClick={applyPeriod}>
                <Icons.adjustments data-icon='inline-start' />
                {t('expenseReport.generate')}
              </Button>
              <Button variant='outline' onClick={showAllPeriods}>
                <Icons.calendar data-icon='inline-start' />
                {t('expenseReport.allPeriods')}
              </Button>
            </CardContent>
          </Card>

          <Card className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:delay-75 motion-safe:duration-300'>
            <CardHeader className='pb-2'>
              <CardDescription>{t('expenseReport.summary')}</CardDescription>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                {periodLabel}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className='text-3xl font-semibold tracking-tight tabular-nums'>
                {formatCurrency(locale, total)}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className='flex min-h-0 flex-1 flex-col'>
          <DataListTable<ExpenseReportRow, object>
            ariaLabel={t('expenseReport.title')}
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
            actionComponent={ExpenseReportActions}
          />
        </div>
      </div>
    </PageContainer>
  );
}

function getColumns(t: Translate): ColumnDef<DataTableFeatures, ExpenseReportRow>[] {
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
    reportColumn('date', 'expenseReport.date', t),
    {
      ...reportColumn('description', 'expenseReport.shortDescription', t),
      enableColumnFilter: true,
      meta: {
        label: t('expenseReport.shortDescription'),
        placeholder: t('expenseReport.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    reportColumn('category', 'expenseReport.category', t),
    {
      accessorKey: 'total',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('expenseReport.total')} />
      ),
      meta: { label: t('expenseReport.total') },
      cell: ({ cell }) => <ExpenseTotal value={cell.getValue<number>()} />
    },
    reportColumn('note', 'expenseReport.notes', t)
  ];
}

function reportColumn(
  accessorKey: keyof ExpenseReportRow,
  label: TranslationKey,
  t: Translate
): ColumnDef<DataTableFeatures, ExpenseReportRow> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    meta: { label: t(label) }
  };
}

function ExpenseTotal({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='font-medium tabular-nums'>{formatCurrency(locale, value)}</span>;
}

function ExpenseReportActions({
  table
}: {
  table: ReactTable<DataTableFeatures, ExpenseReportRow, unknown>;
}) {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const formats = purchaseExportFormats.filter((format) =>
    can(format === 'print' ? 'expense_reports.print.view' : `expense_reports.${format}.export`)
  );
  if (!formats.length) return null;
  const columns: DataTableExportColumn<ExpenseReportRow>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('expenseReport.date'), getValue: (item) => item.date },
    { label: t('expenseReport.shortDescription'), getValue: (item) => item.description },
    { label: t('expenseReport.category'), getValue: (item) => item.category },
    { label: t('expenseReport.total'), getValue: (item) => item.total },
    { label: t('expenseReport.notes'), getValue: (item) => item.note }
  ];

  return (
    <DataTableActionGroup>
      <DataTableExportButtons
        table={table}
        formats={formats}
        columns={columns}
        fileName='expense-report'
        title={t('expenseReport.title')}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
    </DataTableActionGroup>
  );
}

function getPeriodLabel(from: string, to: string, locale: 'az' | 'en' | 'ru', t: Translate) {
  if (!from && !to) return t('expenseReport.allTime');
  const formatter = new Intl.DateTimeFormat(localeTags[locale], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const fromLabel = from ? formatter.format(new Date(`${from}T00:00:00`)) : '…';
  const toLabel = to ? formatter.format(new Date(`${to}T00:00:00`)) : '…';
  return `${fromLabel} — ${toLabel}`;
}
