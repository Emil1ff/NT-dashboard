'use client';

import { useMemo, useState } from 'react';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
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
import { getProductionReport } from '@services/api/reports/reportSuiteApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type {
  ProductionReportItem,
  ProductionReportKind
} from '@services/api/reports/reportSuiteTypes';

type ProductionRow = Omit<ProductionReportItem, 'status'> & { status: string };
type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const titles: Record<ProductionReportKind, TranslationKey> = {
  productionSummary: 'reportSuite.production.summary',
  productionStock: 'reportSuite.production.stock',
  productionCost: 'reportSuite.production.cost',
  productionDevices: 'reportSuite.production.devices',
  productionDefectiveLoss: 'reportSuite.production.defectiveLoss'
};

export function ProductionSnapshotReportPage({ kind }: { kind: ProductionReportKind }) {
  const { locale, t } = useI18n();
  const [remoteId, setRemoteId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [filters, setFilters] = useState({ remoteId: '', from: '', to: '' });
  const currencyTotal =
    kind === 'productionCost' || kind === 'productionDefectiveLoss' || kind === 'productionStock';
  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const columns = getProductionColumns(t, currencyTotal).map((column) =>
    'accessorKey' in column && ['remoteId', 'date', 'status'].includes(String(column.accessorKey))
      ? column
      : { ...column, enableSorting: false }
  );
  const list = useServerList(
    ['production-report', kind, filters],
    columns,
    (options) =>
      getProductionReport(kind, {
        ...options,
        query: {
          ...options.query,
          remote_id: filters.remoteId || undefined,
          from_date: filters.from || undefined,
          to_date: filters.to || undefined
        }
      }),
    (data) => data.total,
    { pageSize: 10 }
  );
  const rows = useMemo<ProductionRow[]>(
    () =>
      (list.data?.items ?? []).map((item) => ({
        ...item,
        date: formatDate(item.date, locale),
        status: t(`reportSuite.production.status.${item.status}`)
      })),
    [list.data, locale, t]
  );

  return (
    <PageContainer pageTitle={t(titles[kind])} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-4'>
        <Card className='shrink-0'>
          <CardContent className='grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] xl:items-end'>
            <Field>
              <FieldLabel htmlFor='production-remote-id'>
                {t('reportSuite.production.remoteId')}
              </FieldLabel>
              <Input
                id='production-remote-id'
                value={remoteId}
                onChange={(event) => setRemoteId(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='production-from'>{t('reportSuite.filter.from')}</FieldLabel>
              <Input
                id='production-from'
                type='date'
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='production-to'>{t('reportSuite.filter.to')}</FieldLabel>
              <Input
                id='production-to'
                type='date'
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
              />
            </Field>
            <Button
              onClick={() => {
                void setPage(1);
                setFilters({ remoteId: remoteId.trim(), from, to });
              }}
            >
              <Icons.search data-icon='inline-start' />
              {t('reportSuite.production.search')}
            </Button>
          </CardContent>
        </Card>
        <div className='flex min-h-0 flex-1 flex-col'>
          <DataListTable<ProductionRow, ProductionActionsProps>
            ariaLabel={t(titles[kind])}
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
              initialState: { pagination: { pageIndex: 0, pageSize: 10 } }
            }}
            actionComponent={ProductionActions}
            actionProps={{ title: t(titles[kind]), costReport: kind === 'productionCost' }}
          />
        </div>
      </div>
    </PageContainer>
  );
}

function getProductionColumns(
  t: Translate,
  currencyTotal: boolean
): ColumnDef<DataTableFeatures, ProductionRow>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    productionColumn('remoteId', 'reportSuite.production.remoteId', t),
    productionColumn('date', 'reportSuite.column.date', t),
    {
      ...productionColumn('status', 'reportSuite.production.status', t),
      cell: ({ cell }) => <Badge variant='secondary'>{cell.getValue<string>()}</Badge>
    },
    productionColumn('quantity', 'reportSuite.production.quantity', t),
    {
      ...productionColumn('total', 'reportSuite.metric.total', t),
      cell: currencyTotal
        ? ({ cell }) => <ProductionTotal value={cell.getValue<number>()} />
        : undefined
    }
  ];
}

function productionColumn(
  accessorKey: keyof ProductionRow,
  label: TranslationKey,
  t: Translate
): ColumnDef<DataTableFeatures, ProductionRow> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    meta: { label: t(label) }
  };
}

function ProductionTotal({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='font-medium tabular-nums'>{formatCurrency(locale, value)}</span>;
}

interface ProductionActionsProps {
  title: string;
  costReport: boolean;
}

function ProductionActions({
  table,
  title,
  costReport
}: ProductionActionsProps & { table: ReactTable<DataTableFeatures, ProductionRow, unknown> }) {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  if (
    !can('production_integration.production_reports.export') &&
    !(costReport && can('production_integration.production_costs.export'))
  )
    return null;
  const columns: DataTableExportColumn<ProductionRow>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('reportSuite.production.remoteId'), getValue: (item) => item.remoteId },
    { label: t('reportSuite.column.date'), getValue: (item) => item.date },
    { label: t('reportSuite.production.status'), getValue: (item) => item.status },
    { label: t('reportSuite.production.quantity'), getValue: (item) => item.quantity },
    { label: t('reportSuite.metric.total'), getValue: (item) => item.total }
  ];
  return (
    <DataTableActionGroup>
      <DataTableExportButtons
        table={table}
        columns={columns}
        fileName='production-report'
        title={title}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
    </DataTableActionGroup>
  );
}

function formatDate(date: string, locale: 'az' | 'en' | 'ru') {
  return new Intl.DateTimeFormat(localeTags[locale], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(`${date}T00:00:00`));
}
