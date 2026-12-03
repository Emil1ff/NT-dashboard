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
  titleKey?: TranslationKey;
  descriptionKey?: TranslationKey;
}

export function SalesTrendChart({
  data,
  titleKey = 'overview.salesTrend',
  descriptionKey = 'overview.salesTrendDescription'
}: SalesTrendChartProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const isChartAnimationEnabled = shouldReduceMotion !== true;
  const hasPurchases = data.some((item) => item.purchases !== 0);
  const localizedData = data.map((item) => ({
    ...item,
    label: t(`month.${item.month}` as TranslationKey)
  }));
  const config = {
    sales: { label: t('overview.sales'), color: 'var(--chart-1)' },
    purchases: { label: t('overview.purchases'), color: 'var(--chart-2)' }
  } satisfies ChartConfig;

  return (
    <Card className='group/chart h-full will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:bg-muted/10 hover:shadow-lg motion-reduce:translate-none motion-reduce:transition-none'>
      <CardHeader>
        <CardTitle className='transition-colors duration-300 group-hover/chart:text-primary motion-reduce:transition-none'>
          {t(titleKey)}
        </CardTitle>
        <CardDescription>{t(descriptionKey)}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className='h-[320px] min-h-[280px] w-full cursor-crosshair aspect-auto [&_.recharts-area-area]:transition-opacity [&_.recharts-area-area]:duration-300 group-hover/chart:[&_.recharts-area-area]:opacity-90 [&_.recharts-active-dot]:transition-transform [&_.recharts-active-dot]:duration-200 motion-reduce:[&_.recharts-area-area]:transition-none motion-reduce:[&_.recharts-active-dot]:transition-none'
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
            {hasPurchases && (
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
            )}
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
