'use client';

import { useReducedMotion } from 'motion/react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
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
import type { MonthlySalesPoint } from '@services/api/overview/overviewTypes';

interface SalesTrendChartProps {
  data: MonthlySalesPoint[];
}

export function SalesTrendChart({ data }: SalesTrendChartProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const isChartAnimationEnabled = shouldReduceMotion !== true;
  const localizedData = data.map((item) => ({
    ...item,
    label: t(`month.${item.month}` as TranslationKey)
  }));
  const config = {
    sales: { label: t('overview.sales'), color: 'var(--chart-1)' },
    purchases: { label: t('overview.purchases'), color: 'var(--chart-2)' }
  } satisfies ChartConfig;

  return (
    <Card className='h-full transition-shadow duration-300 ease-out hover:shadow-md motion-reduce:transition-none'>
      <CardHeader>
        <CardTitle>{t('overview.salesTrend')}</CardTitle>
        <CardDescription>{t('overview.salesTrendDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className='h-[320px] min-h-[280px] w-full cursor-crosshair aspect-auto'
        >
          <AreaChart accessibilityLayer data={localizedData} margin={{ left: 4, right: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={42} />
            <ChartTooltip
              cursor={false}
              isAnimationActive={false}
              wrapperStyle={{ pointerEvents: 'none' }}
              content={<ChartTooltipContent indicator='line' />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Area
              dataKey='sales'
              type='monotone'
              fill='var(--color-sales)'
              fillOpacity={0.22}
              stroke='var(--color-sales)'
              strokeWidth={2}
              isAnimationActive={isChartAnimationEnabled}
              animationBegin={120}
              animationDuration={900}
              animationEasing='ease-out'
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
            <Area
              dataKey='purchases'
              type='monotone'
              fill='var(--color-purchases)'
              fillOpacity={0.12}
              stroke='var(--color-purchases)'
              strokeWidth={2}
              isAnimationActive={isChartAnimationEnabled}
              animationBegin={240}
              animationDuration={900}
              animationEasing='ease-out'
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
