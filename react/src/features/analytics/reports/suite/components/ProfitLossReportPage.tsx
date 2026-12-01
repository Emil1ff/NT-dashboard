'use client';

import { useState } from 'react';
import { toast } from 'sonner';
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
import { getProfitLossReport } from '@services/api/reports/reportSuiteApi';

export function ProfitLossReportPage({ data }: { data: ProfitLossReport }) {
  const { t } = useI18n();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [period, setPeriod] = useState<{ from: string; to: string } | null>(null);
  const [report, setReport] = useState(data);
  const [loading, setLoading] = useState(false);
  const currentIncome = report.current.sales;
  const previousIncome = report.previous?.sales ?? 0;
  const currentExpenses = report.current.cogs + (report.current.expenses ?? 0);
  const previousExpenses = (report.previous?.cogs ?? 0) + (report.previous?.expenses ?? 0);
  const currentProfit = currentIncome - currentExpenses;
  const previousProfit = previousIncome - previousExpenses;
  const previousAvailable = Boolean(report.hasPrevious);

  async function applyPeriod() {
    if (!from || !to || from > to) {
      toast.error(t('reportSuite.validation.period'));
      return;
    }
    setLoading(true);
    try {
      setReport(await getProfitLossReport(from, to));
      setPeriod({ from, to });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }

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
            <Button disabled={loading} onClick={() => void applyPeriod()}>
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
              {t('reportSuite.profitLoss.period')}:{' '}
              {period ? `${period.from} - ${period.to}` : t('reportSuite.filter.allTime')}
            </p>
          </CardHeader>
          <CardContent>
            <div className='overflow-hidden rounded-xl border'>
              <StatementHeader />
              <StatementSection label={t('reportSuite.profitLoss.income')} />
              <StatementRow
                label={t('reportSuite.profitLoss.salesIncome')}
                current={report.current.sales}
                previous={report.previous?.sales ?? 0}
                previousAvailable={previousAvailable}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.totalIncome')}
                current={currentIncome}
                previous={previousIncome}
                previousAvailable={previousAvailable}
                strong
              />
              <StatementSection label={t('reportSuite.profitLoss.expenses')} />
              <StatementRow
                label={t('reportSuite.profitLoss.cogs')}
                current={report.current.cogs}
                previous={report.previous?.cogs ?? 0}
                previousAvailable={previousAvailable}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.otherExpenses')}
                current={report.current.expenses}
                previous={report.previous?.expenses ?? 0}
                previousAvailable={previousAvailable}
              />
              <StatementRow
                label={t('reportSuite.profitLoss.totalExpenses')}
                current={currentExpenses}
                previous={previousExpenses}
                previousAvailable={previousAvailable}
                strong
              />
              <StatementRow
                label={t('reportSuite.profitLoss.net')}
                current={currentProfit}
                previous={previousProfit}
                previousAvailable={previousAvailable}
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
  previousAvailable = true,
  strong,
  accent
}: {
  label: string;
  current: number;
  previous: number;
  previousAvailable?: boolean;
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
        {previousAvailable ? formatCurrency(locale, previous) : '—'}
      </span>
    </div>
  );
}
