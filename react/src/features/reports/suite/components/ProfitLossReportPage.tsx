'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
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
import type { ProfitLossReport } from '@services/api/reports/reportSuiteTypes';

export function ProfitLossReportPage({ data }: { data: ProfitLossReport }) {
  const { locale, t } = useI18n();
  const [from, setFrom] = useState('2026-10-12');
  const [to, setTo] = useState('2026-11-12');
  const currentIncome = data.current.sales + data.current.services + data.current.other;
  const previousIncome = data.previous.sales + data.previous.services + data.previous.other;
  const currentProfit = currentIncome - data.current.cogs;
  const previousProfit = previousIncome - data.previous.cogs;

  return (
    <PageContainer pageTitle={t('reportSuite.profitLoss.title')}>
      <div className='space-y-4'>
        <Card>
          <CardHeader className='pb-3'>
            <CardTitle>{t('reportSuite.filter.title')}</CardTitle>
            <CardDescription>{t('reportSuite.filter.description')}</CardDescription>
          </CardHeader>
          <CardContent className='grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto] lg:items-end'>
            <Field>
              <FieldLabel htmlFor='profit-loss-from'>{t('reportSuite.filter.from')}</FieldLabel>
              <Input
                id='profit-loss-from'
                type='date'
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='profit-loss-to'>{t('reportSuite.filter.to')}</FieldLabel>
              <Input
                id='profit-loss-to'
                type='date'
                value={to}
                min={from}
                onChange={(event) => setTo(event.target.value)}
              />
            </Field>
            <Button>
              <Icons.adjustments data-icon='inline-start' />
              {t('reportSuite.filter.apply')}
            </Button>
            <Button variant='outline' onClick={() => window.print()}>
              <Icons.printer data-icon='inline-start' />
              {t('customer.toolbar.print')}
            </Button>
          </CardContent>
        </Card>

        <Card className='mx-auto max-w-4xl print:border-0 print:shadow-none'>
          <CardHeader className='text-center'>
            <CardDescription>{t('reportSuite.profitLoss.company')}</CardDescription>
            <CardTitle className='text-2xl'>{t('reportSuite.profitLoss.statement')}</CardTitle>
            <p className='text-sm text-muted-foreground'>
              {t('reportSuite.profitLoss.period')}: {from} — {to}
            </p>
          </CardHeader>
          <CardContent>
            <div className='overflow-hidden rounded-xl border'>
              <StatementHeader />
              <StatementSection label={t('reportSuite.profitLoss.income')} />
              <StatementRow
                label={t('reportSuite.profitLoss.salesIncome')}
                current={data.current.sales}
                previous={data.previous.sales}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.serviceIncome')}
                current={data.current.services}
                previous={data.previous.services}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.otherIncome')}
                current={data.current.other}
                previous={data.previous.other}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.totalIncome')}
                current={currentIncome}
                previous={previousIncome}
                strong
              />
              <StatementSection label={t('reportSuite.profitLoss.expenses')} />
              <StatementRow
                label={t('reportSuite.profitLoss.cogs')}
                current={data.current.cogs}
                previous={data.previous.cogs}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.totalExpenses')}
                current={data.current.cogs}
                previous={data.previous.cogs}
                strong
              />
              <StatementRow
                label={t('reportSuite.profitLoss.net')}
                current={currentProfit}
                previous={previousProfit}
                strong
                accent
              />
            </div>
            <p className='mt-4 text-xs text-muted-foreground'>{t('reportSuite.profitLoss.note')}</p>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}

function StatementHeader() {
  const { t } = useI18n();
  return (
    <div className='grid grid-cols-[minmax(0,1fr)_10rem_10rem] bg-muted/60 text-sm font-medium max-sm:grid-cols-[minmax(0,1fr)_7rem_7rem]'>
      <span className='p-3' />
      <span className='border-l p-3 text-right'>{t('reportSuite.profitLoss.current')}</span>
      <span className='border-l p-3 text-right'>{t('reportSuite.profitLoss.previous')}</span>
    </div>
  );
}

function StatementSection({ label }: { label: string }) {
  return <div className='border-t bg-muted/35 px-3 py-2 text-sm font-semibold'>{label}</div>;
}

function StatementRow({
  label,
  current,
  previous,
  strong,
  accent
}: {
  label: string;
  current: number;
  previous: number;
  strong?: boolean;
  accent?: boolean;
}) {
  const { locale } = useI18n();
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_10rem_10rem] border-t text-sm max-sm:grid-cols-[minmax(0,1fr)_7rem_7rem] ${accent ? 'bg-primary/10' : ''} ${strong ? 'font-semibold' : ''}`}
    >
      <span className='p-3'>{label}</span>
      <span className='border-l p-3 text-right tabular-nums'>
        {formatCurrency(locale, current)}
      </span>
      <span className='border-l p-3 text-right tabular-nums'>
        {formatCurrency(locale, previous)}
      </span>
    </div>
  );
}
