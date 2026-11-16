'use client';

import { useReducedMotion } from 'motion/react';
import { Pie, PieChart } from 'recharts';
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
import type { SalesChannelPoint } from '@services/api/overview/overviewTypes';

interface SalesChannelChartProps {
  data: SalesChannelPoint[];
}

export function SalesChannelChart({ data }: SalesChannelChartProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const isChartAnimationEnabled = shouldReduceMotion !== true;
  const config = {
    value: { label: t('overview.sales') },
    cash: { label: t('overview.channel.cash'), color: 'var(--chart-1)' },
    card: { label: t('overview.channel.card'), color: 'var(--chart-2)' },
    credit: { label: t('overview.channel.credit'), color: 'var(--chart-3)' }
  } satisfies ChartConfig;
  const chartData = data.map((item) => ({
    ...item,
    fill: `var(--color-${item.channel})`
  }));

  return (
    <Card className='group/chart h-full will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:bg-muted/10 hover:shadow-lg motion-reduce:translate-none motion-reduce:transition-none'>
      <CardHeader>
        <CardTitle className='transition-colors duration-300 group-hover/chart:text-primary motion-reduce:transition-none'>
          {t('overview.salesByChannel')}
        </CardTitle>
        <CardDescription>{t('overview.salesByChannelDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className='mx-auto h-[320px] min-h-[280px] w-full max-w-md cursor-crosshair aspect-auto [&_.recharts-sector]:transition-[opacity,filter] [&_.recharts-sector]:duration-300 [&_.recharts-sector:hover]:opacity-80 [&_.recharts-sector:hover]:brightness-110 motion-reduce:[&_.recharts-sector]:transition-none'
        >
          <PieChart accessibilityLayer>
            <ChartTooltip
              cursor={false}
              isAnimationActive={false}
              wrapperStyle={{ pointerEvents: 'none' }}
              content={<ChartTooltipContent nameKey='channel' hideLabel />}
            />
            <Pie
              data={chartData}
              dataKey='value'
              nameKey='channel'
              innerRadius={64}
              outerRadius={104}
              paddingAngle={3}
              isAnimationActive={isChartAnimationEnabled}
              animationBegin={180}
              animationDuration={900}
              animationEasing='ease-out'
              activeShape={false}
            />
            <ChartLegend content={<ChartLegendContent nameKey='channel' />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
