'use client';

import { useReducedMotion } from 'motion/react';
import { RadialBar, RadialBarChart } from 'recharts';
import { useI18n } from '@core/i18n/I18nProvider';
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
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent
} from '@shared/components/ui/Chart';
import type { OverviewMetric, OverviewMetricId } from '@services/api/overview/overviewTypes';

interface InventoryAlertsChartProps {
  metrics: OverviewMetric[];
}

const inventoryMetricIds = [
  'totalProducts',
  'totalWarehouses',
  'totalStock',
  'totalProductCategories',
  'expiredProducts',
  'lowStock',
  'outOfStock'
] as const satisfies OverviewMetricId[];

export function InventoryAlertsChart({ metrics }: InventoryAlertsChartProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const metricsById = new Map(metrics.map((metric) => [metric.id, metric]));
  const config = {
    value: { label: t('overview.inventoryAlerts') },
    totalProducts: {
      label: t('overview.metric.totalProducts'),
      color: 'var(--chart-1)'
    },
    totalWarehouses: {
      label: t('overview.metric.totalWarehouses'),
      color: 'var(--chart-2)'
    },
    totalStock: {
      label: t('overview.metric.totalStock'),
      color: 'var(--chart-3)'
    },
    totalProductCategories: {
      label: t('overview.metric.totalProductCategories'),
      color: 'var(--chart-4)'
    },
    expiredProducts: {
      label: t('overview.metric.expiredProducts'),
      color: 'var(--chart-5)'
    },
    lowStock: { label: t('overview.metric.lowStock'), color: 'var(--chart-1)' },
    outOfStock: { label: t('overview.metric.outOfStock'), color: 'var(--chart-2)' }
  } satisfies ChartConfig;
  const chartData = inventoryMetricIds.flatMap((metric) => {
    const item = metricsById.get(metric);
    if (!item) return [];
    return [{ metric, value: item.value, fill: `var(--color-${metric})` }];
  });

  return (
    <Card className='group/chart h-full will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:bg-muted/10 hover:shadow-lg motion-reduce:translate-none motion-reduce:transition-none'>
      <CardHeader>
        <CardTitle className='transition-colors duration-300 group-hover/chart:text-primary motion-reduce:transition-none'>
          {t('overview.inventoryAlerts')}
        </CardTitle>
        <CardDescription>{t('overview.inventoryAlertsDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length ? (
          <ChartContainer
            config={config}
            className='mx-auto h-[320px] min-h-[280px] w-full max-w-lg cursor-crosshair aspect-auto [&_.recharts-radial-bar-sector]:transition-[opacity,filter] [&_.recharts-radial-bar-sector]:duration-300 [&_.recharts-radial-bar-sector:hover]:opacity-85 [&_.recharts-radial-bar-sector:hover]:brightness-110 motion-reduce:[&_.recharts-radial-bar-sector]:transition-none'
          >
            <RadialBarChart
              accessibilityLayer
              data={chartData}
              innerRadius='24%'
              outerRadius='88%'
              startAngle={90}
              endAngle={-270}
            >
              <ChartTooltip
                cursor={false}
                isAnimationActive={false}
                wrapperStyle={{ pointerEvents: 'none' }}
                content={<ChartTooltipContent nameKey='metric' hideLabel />}
              />
              <RadialBar
                dataKey='value'
                background
                cornerRadius={10}
                isAnimationActive={shouldReduceMotion !== true}
                animationBegin={180}
                animationDuration={900}
                animationEasing='ease-out'
              />
              <ChartLegend
                content={
                  <ChartLegendContent nameKey='metric' className='flex-wrap gap-x-4 gap-y-2' />
                }
              />
            </RadialBarChart>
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
