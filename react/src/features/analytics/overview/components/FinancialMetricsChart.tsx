'use client';

import type { ComponentProps } from 'react';
import { useReducedMotion } from 'motion/react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@shared/components/ui/Chart';
import type { OverviewMetric, OverviewMetricId } from '@services/api/overview/overviewTypes';

interface FinancialMetricsChartProps {
  metrics: OverviewMetric[];
}

const financialMetricIds = [
  'salesAmount',
  'purchaseAmount',
  'expenseAmount',
  'ownSalesAmount',
  'totalPayables',
  'returnAmount',
  'receivables'
] as const satisfies OverviewMetricId[];

type FinancialMetricId = (typeof financialMetricIds)[number];

const financialMetricLabels: Record<FinancialMetricId, TranslationKey> = {
  salesAmount: 'overview.metric.salesAmount',
  purchaseAmount: 'overview.metric.purchaseAmount',
  expenseAmount: 'overview.metric.expenseAmount',
  ownSalesAmount: 'overview.metric.ownSalesAmount',
  totalPayables: 'overview.metric.totalPayables',
  returnAmount: 'overview.metric.returnAmount',
  receivables: 'overview.metric.receivables'
};

function FinancialTooltipContent({ active, payload }: ComponentProps<typeof ChartTooltipContent>) {
  const { locale, t } = useI18n();
  if (!active || !payload?.length) return null;

  const item = payload[0];
  const id = item.payload.id as FinancialMetricId;

  return (
    <div className='min-w-56 rounded-lg border border-border/50 bg-background px-2.5 py-2 text-xs shadow-xl'>
      <div className='flex items-center justify-between gap-4'>
        <span className='text-muted-foreground'>{t(financialMetricLabels[id])}</span>
        <span className='font-mono font-medium text-foreground tabular-nums'>
          {formatCurrency(locale, Number(item.value))}
        </span>
      </div>
    </div>
  );
}

export function FinancialMetricsChart({ metrics }: FinancialMetricsChartProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const metricsById = new Map(metrics.map((metric) => [metric.id, metric]));
  const config = {
    salesAmount: { label: t(financialMetricLabels.salesAmount), color: 'var(--chart-1)' },
    purchaseAmount: { label: t(financialMetricLabels.purchaseAmount), color: 'var(--chart-2)' },
    expenseAmount: { label: t(financialMetricLabels.expenseAmount), color: 'var(--chart-3)' },
    ownSalesAmount: { label: t(financialMetricLabels.ownSalesAmount), color: 'var(--chart-4)' },
    totalPayables: { label: t(financialMetricLabels.totalPayables), color: 'var(--chart-5)' },
    returnAmount: { label: t(financialMetricLabels.returnAmount), color: 'var(--chart-4)' },
    receivables: { label: t(financialMetricLabels.receivables), color: 'var(--chart-5)' }
  } satisfies ChartConfig;
  const chartData = financialMetricIds.flatMap((id) => {
    const metric = metricsById.get(id);
    if (!metric) return [];

    return [
      {
        id,
        label: String(config[id].label),
        value: metric.value,
        fill: `var(--color-${id})`
      }
    ];
  });

  return (
    <Card className='group/chart h-full will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:bg-muted/10 hover:shadow-lg motion-reduce:translate-none motion-reduce:transition-none'>
      <CardHeader>
        <CardTitle className='transition-colors duration-300 group-hover/chart:text-primary motion-reduce:transition-none'>
          {t('overview.financialComparison')}
        </CardTitle>
        <CardDescription>{t('overview.financialComparisonDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length ? (
          <ChartContainer
            config={config}
            className='h-[320px] min-h-[280px] w-full cursor-crosshair aspect-auto [&_.recharts-rectangle]:transition-[opacity,filter] [&_.recharts-rectangle]:duration-300 [&_.recharts-rectangle:hover]:brightness-110 motion-reduce:[&_.recharts-rectangle]:transition-none'
          >
            <BarChart
              accessibilityLayer
              data={chartData}
              layout='vertical'
              margin={{ left: 8, right: 20 }}
            >
              <CartesianGrid horizontal={false} />
              <XAxis type='number' hide />
              <YAxis
                dataKey='label'
                type='category'
                tickLine={false}
                axisLine={false}
                width={128}
                tickMargin={8}
              />
              <ChartTooltip
                cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
                isAnimationActive={false}
                wrapperStyle={{ pointerEvents: 'none' }}
                content={<FinancialTooltipContent />}
              />
              <Bar
                dataKey='value'
                radius={[0, 8, 8, 0]}
                barSize={24}
                isAnimationActive={shouldReduceMotion !== true}
                animationBegin={140}
                animationDuration={900}
                animationEasing='ease-out'
              >
                {chartData.map((item) => (
                  <Cell key={item.id} fill={item.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : (
          <div className='flex h-[320px] items-center justify-center text-sm text-muted-foreground'>
            {t('overview.noChartData')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
