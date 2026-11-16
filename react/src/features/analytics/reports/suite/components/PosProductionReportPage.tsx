'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { PosProductionReport } from '@services/api/reports/reportSuiteTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface LinkedReportRow {
  id: number;
  report: string;
  period: string;
  status: string;
  quantity: number;
  total: string;
  url: string;
}

export function PosProductionReportPage({ data }: { data: PosProductionReport }) {
  const { locale, t } = useI18n();
  const [remoteId, setRemoteId] = useState('');
  const netSales = data.grossSales - data.saleReturns;
  const reportRows: LinkedReportRow[] = [
    ['reportSuite.production.summary', '/dashboard/reports/production-summary'],
    ['reportSuite.production.stock', '/dashboard/reports/production-stock'],
    ['reportSuite.production.cost', '/dashboard/reports/production-cost'],
    ['reportSuite.production.devices', '/dashboard/reports/production-devices'],
    ['reportSuite.production.defectiveLoss', '/dashboard/reports/production-defective-loss']
  ].map(([label, url], index) => ({
    id: index + 1,
    report: t(label as TranslationKey),
    period: t('reportSuite.filter.allTime'),
    status: t('reportSuite.production.status.completed'),
    quantity: index === 1 ? data.stockQuantity : 0,
    total: index === 1 ? formatCurrency(locale, data.stockValue) : '—',
    url
  }));

  return (
    <PageContainer pageTitle={t('reportSuite.posProduction.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-4'>
        <Card className='shrink-0'>
          <CardContent className='grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_auto] xl:items-end'>
            <Field>
              <FieldLabel>{t('reportSuite.column.warehouse')}</FieldLabel>
              <Input value={t('reportSuite.warehouse.central')} readOnly />
            </Field>
            <Field>
              <FieldLabel htmlFor='pos-from'>{t('reportSuite.filter.from')}</FieldLabel>
              <Input id='pos-from' type='date' />
            </Field>
            <Field>
              <FieldLabel htmlFor='pos-to'>{t('reportSuite.filter.to')}</FieldLabel>
              <Input id='pos-to' type='date' />
            </Field>
            <Field>
              <FieldLabel htmlFor='pos-remote-id'>
                {t('reportSuite.production.remoteId')}
              </FieldLabel>
              <Input
                id='pos-remote-id'
                value={remoteId}
                onChange={(event) => setRemoteId(event.target.value)}
              />
            </Field>
            <Button>
              <Icons.adjustments data-icon='inline-start' />
              {t('reportSuite.filter.apply')}
            </Button>
          </CardContent>
        </Card>

        <div className='grid shrink-0 gap-4 xl:grid-cols-2'>
          <MetricGroup
            title={t('reportSuite.posProduction.sales')}
            metrics={[
              [t('reportSuite.posProduction.grossSales'), data.grossSales],
              [t('reportSuite.posProduction.saleReturns'), data.saleReturns],
              [t('reportSuite.posProduction.netSales'), netSales],
              [t('reportSuite.posProduction.paid'), data.paid],
              [t('reportSuite.posProduction.due'), data.due]
            ]}
          />
          <MetricGroup
            title={t('reportSuite.posProduction.payments')}
            metrics={[[t('reportSuite.posProduction.payments'), data.payments]]}
          />
          <MetricGroup
            title={t('reportSuite.posProduction.purchases')}
            metrics={[
              [t('reportSuite.posProduction.orderedPurchases'), data.orderedPurchases],
              [t('reportSuite.posProduction.receivedPurchases'), data.receivedPurchases],
              [t('reportSuite.posProduction.purchaseCost'), data.purchaseCost]
            ]}
          />
          <MetricGroup
            title={t('reportSuite.posProduction.expenses')}
            metrics={[[t('reportSuite.posProduction.expenses'), data.expenses]]}
          />
          <MetricGroup
            title={t('reportSuite.posProduction.stock')}
            className='xl:col-span-2'
            metrics={[
              [t('reportSuite.posProduction.stockQuantity'), data.stockQuantity, false],
              [t('reportSuite.posProduction.stockValue'), data.stockValue]
            ]}
          />
        </div>

        <div className='flex min-h-0 flex-1 flex-col'>
          <DataListTable<LinkedReportRow>
            ariaLabel={t('reportSuite.posProduction.title')}
            fillRows
            options={{
              data: reportRows,
              columns: getLinkedColumns(t),
              mode: 'client',
              shallow: true,
              initialState: {
                pagination: { pageIndex: 0, pageSize: 10 },
                columnPinning: { start: [], end: ['actions'] }
              }
            }}
          />
        </div>
      </div>
    </PageContainer>
  );
}

function MetricGroup({
  title,
  metrics,
  className
}: {
  title: string;
  metrics: Array<[string, number, boolean?]>;
  className?: string;
}) {
  const { locale } = useI18n();
  return (
    <Card className={className}>
      <CardHeader className='pb-2'>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-2 sm:grid-cols-2'>
        {metrics.map(([label, value, currency = true]) => (
          <div
            key={label}
            className='flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3'
          >
            <span className='text-sm text-muted-foreground'>{label}</span>
            <span className='font-semibold tabular-nums'>
              {currency ? formatCurrency(locale, value) : value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function getLinkedColumns(t: Translate): ColumnDef<DataTableFeatures, LinkedReportRow>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    linkedColumn('report', 'reportSuite.posProduction.report', t),
    linkedColumn('period', 'reportSuite.posProduction.period', t),
    linkedColumn('status', 'reportSuite.production.status', t),
    linkedColumn('quantity', 'reportSuite.production.quantity', t),
    linkedColumn('total', 'reportSuite.metric.total', t),
    {
      id: 'actions',
      header: t('customer.actions.title'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          size='sm'
          variant='outline'
          render={
            <Link
              href={row.original.url}
              aria-label={`${t('customer.actions.view')}: ${row.original.report}`}
            />
          }
        >
          {t('customer.actions.view')}
          <Icons.arrowRight data-icon='inline-end' />
        </Button>
      )
    }
  ];
}

function linkedColumn(
  accessorKey: keyof LinkedReportRow,
  label: TranslationKey,
  t: Translate
): ColumnDef<DataTableFeatures, LinkedReportRow> {
  return {
    accessorKey,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    meta: { label: t(label) }
  };
}
