'use client';

// page-convention: interaction-form for report query filters.
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useAccess } from '@core/access/AccessProvider';
import { navigationKeysForPath } from '@core/access/accessConfig';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { Input } from '@shared/components/ui/Input';
import { getPosProductionReport } from '@services/api/reports/reportSuiteApi';
import type {
  CombinedReportFilter,
  CombinedReportQuery
} from '@services/api/reports/reportSuiteTypes';

const routes: Record<string, string> = {
  sales: '/dashboard/reports/sales',
  payments: '/dashboard/reports/payments',
  purchases: '/dashboard/reports/purchases',
  expenses: '/dashboard/reports/expenses',
  warehouse_stock: '/dashboard/reports/warehouse-stock',
  summary: '/dashboard/reports/production-summary',
  stock: '/dashboard/reports/production-stock',
  cost: '/dashboard/reports/production-cost',
  devices: '/dashboard/reports/production-devices',
  defective_loss: '/dashboard/reports/production-defective-loss'
};

export function PosProductionReportPage() {
  const { selectedBranch } = usePosBranch();
  return <CombinedReport key={selectedBranch.id} branchId={selectedBranch.id} />;
}

function CombinedReport({ branchId }: { branchId: number }) {
  const { t, locale } = useI18n();
  const { canNavigate } = useAccess();
  const [draft, setDraft] = useState<CombinedReportQuery>({});
  const [filters, setFilters] = useState<CombinedReportQuery>({});
  const report = useQuery({
    queryKey: ['combined-report', branchId, locale, filters],
    queryFn: ({ signal }) => getPosProductionReport(filters, signal),
    placeholderData: (previous) => previous,
    retry: false
  });

  const labels: Record<CombinedReportFilter, string> = {
    warehouse: t('production.field.warehouse'),
    from_date: t('reportSuite.filter.from'),
    to_date: t('reportSuite.filter.to'),
    remote_id: t('reportSuite.production.remoteId')
  };
  const invalidDates = !!draft.from_date && !!draft.to_date && draft.from_date > draft.to_date;
  const data = report.data;

  function reportLink(key: string) {
    const href = routes[key];
    return href && navigationKeysForPath(href).some(canNavigate) ? (
      <Button
        nativeButton={false}
        size='sm'
        variant='outline'
        render={<Link href={href} aria-label={t('customer.actions.view')} />}
      >
        {t('customer.actions.view')}
      </Button>
    ) : null;
  }

  return (
    <PageContainer pageTitle={t('reportSuite.posProduction.title')}>
      <div className='space-y-4'>
        {data && (data.filters.length > 0 || data.all_time) && (
          <form
            className='flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4'
            onSubmit={(event) => {
              event.preventDefault();
              if (!invalidDates) setFilters(draft);
            }}
          >
            {data.filters.map((field) => (
              <label key={field} className='grid min-w-36 gap-1 text-sm font-medium'>
                {labels[field]}
                {field === 'warehouse' ? (
                  <select
                    className='h-8 rounded-md border bg-background px-2 text-foreground'
                    value={draft.warehouse ?? ''}
                    onChange={(event) => setDraft({ ...draft, warehouse: event.target.value })}
                  >
                    <option value=''>{t('common.select')}</option>
                    {data.warehouses.map(({ id, name }) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    type={field === 'remote_id' ? 'text' : 'date'}
                    value={draft[field] ?? ''}
                    onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                  />
                )}
              </label>
            ))}
            {data.filters.length > 0 && (
              <Button type='submit' disabled={invalidDates || report.isFetching}>
                {t('reportSuite.filter.apply')}
              </Button>
            )}
            {data.all_time && (
              <Button
                type='button'
                variant='outline'
                disabled={report.isFetching}
                onClick={() => {
                  const allTime = { warehouse: draft.warehouse, remote_id: draft.remote_id };
                  setDraft(allTime);
                  setFilters({ ...allTime, q: 'all-time' });
                }}
              >
                {t('reportSuite.filter.allTime')}
              </Button>
            )}
            {invalidDates && (
              <p role='alert' className='w-full text-sm text-destructive'>
                {t('reportSuite.validation.period')}
              </p>
            )}
          </form>
        )}
        {report.isFetching && (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('common.loading')}
          </p>
        )}
        {report.isError ? (
          <div role='alert' className='flex flex-wrap items-center gap-3 rounded-lg border p-4'>
            <p className='text-sm text-destructive'>{report.error.message}</p>
            <Button variant='outline' onClick={() => void report.refetch()}>
              {t('customer.toolbar.refresh')}
            </Button>
          </div>
        ) : (
          data && (
            <>
              {data.range && (
                <p className='text-sm text-muted-foreground'>
                  {t('reportSuite.posProduction.period')} · {data.range}
                </p>
              )}
              <div className='grid gap-4 xl:grid-cols-2'>
                {data.pos.map((section) => (
                  <Card key={section.key}>
                    <CardHeader className='flex flex-row items-center justify-between gap-2'>
                      <CardTitle>{section.label}</CardTitle>
                      {reportLink(section.key)}
                    </CardHeader>
                    {section.metrics.length > 0 && (
                      <CardContent>
                        <dl className='grid gap-2 sm:grid-cols-2'>
                          {section.metrics.map(({ label, value }) => (
                            <Metric key={label} label={label} value={value} locale={locale} />
                          ))}
                        </dl>
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
              <div className='grid gap-4 xl:grid-cols-2'>
                {data.production.map((section) => (
                  <Card key={section.type}>
                    <CardHeader className='flex flex-row items-center justify-between gap-2'>
                      <CardTitle>{section.title || section.label}</CardTitle>
                      {reportLink(section.type)}
                    </CardHeader>
                    <CardContent>
                      <dl className='grid gap-2 sm:grid-cols-2'>
                        {section.period_label !== undefined && (
                          <Metric
                            label={t('reportSuite.posProduction.period')}
                            value={section.period_label}
                            locale={locale}
                          />
                        )}
                        {section.status !== undefined && (
                          <Metric
                            label={t('production.field.status')}
                            value={section.status}
                            locale={locale}
                          />
                        )}
                        {section.snapshot_at !== undefined && (
                          <Metric
                            label={t('reportSuite.posProduction.snapshot')}
                            value={section.snapshot_at}
                            locale={locale}
                          />
                        )}
                        {section.rows_count !== undefined && (
                          <Metric
                            label={t('reportSuite.posProduction.rows')}
                            value={section.rows_count}
                            locale={locale}
                          />
                        )}
                        {(section.totals ?? []).map(({ label, value }) => (
                          <Metric key={label} label={label} value={value} locale={locale} />
                        ))}
                      </dl>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {!data.pos.length && !data.production.length && (
                <p className='rounded-lg border p-4 text-sm text-muted-foreground'>
                  {t('table.empty.noData.title')}
                </p>
              )}
            </>
          )
        )}
      </div>
    </PageContainer>
  );
}

function Metric({
  label,
  value,
  locale
}: {
  label: string;
  value: string | number | null;
  locale: string;
}) {
  return (
    <div className='flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3'>
      <dt className='text-sm text-muted-foreground'>{label}</dt>
      <dd className='font-semibold tabular-nums'>
        {typeof value === 'number'
          ? new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(value)
          : value || '—'}
      </dd>
    </div>
  );
}
