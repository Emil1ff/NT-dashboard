'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, formatNumber, type TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle
} from '@shared/components/ui/Item';
import type { OverviewMetric, OverviewMetricId } from '@services/api/overview/overviewTypes';

interface MetricPresentation {
  label: TranslationKey;
  icon: keyof typeof Icons;
}

const metricPresentation: Record<OverviewMetricId, MetricPresentation> = {
  totalProducts: { label: 'overview.metric.totalProducts', icon: 'product' },
  totalSuppliers: { label: 'overview.metric.totalSuppliers', icon: 'suppliers' },
  totalCustomers: { label: 'overview.metric.totalCustomers', icon: 'customers' },
  totalSales: { label: 'overview.metric.totalSales', icon: 'reports' },
  totalPurchases: { label: 'overview.metric.totalPurchases', icon: 'purchases' },
  totalIncome: { label: 'overview.metric.totalIncome', icon: 'trendingUp' },
  salesAmount: { label: 'overview.metric.salesAmount', icon: 'billing' },
  purchaseAmount: { label: 'overview.metric.purchaseAmount', icon: 'inventory' },
  expenseAmount: { label: 'overview.metric.expenseAmount', icon: 'accounting' },
  salesReturns: { label: 'overview.metric.salesReturns', icon: 'salesReturn' },
  returnAmount: { label: 'overview.metric.returnAmount', icon: 'salesReturn' },
  pendingReturns: { label: 'overview.metric.pendingReturns', icon: 'clock' },
  totalDebt: { label: 'overview.metric.totalDebt', icon: 'creditCard' },
  expiredProducts: { label: 'overview.metric.expiredProducts', icon: 'warning' },
  outOfStock: { label: 'overview.metric.outOfStock', icon: 'eyeOff' },
  lowStock: { label: 'overview.metric.lowStock', icon: 'alertCircle' },
  totalWarehouses: { label: 'overview.metric.totalWarehouses', icon: 'warehouse' },
  totalDiscounts: { label: 'overview.metric.totalDiscounts', icon: 'marketing' },
  customerCards: { label: 'overview.metric.customerCards', icon: 'account' },
  giftCards: { label: 'overview.metric.giftCards', icon: 'billing' },
  activeCustomerCards: { label: 'overview.metric.activeCustomerCards', icon: 'badgeCheck' },
  receivables: { label: 'overview.metric.receivables', icon: 'trendingUp' }
};

const primaryMetrics: OverviewMetricId[] = [
  'salesAmount',
  'purchaseAmount',
  'totalIncome',
  'receivables'
];

const metricGroups: Array<{
  title: TranslationKey;
  description: TranslationKey;
  metrics: OverviewMetricId[];
}> = [
  {
    title: 'overview.group.inventory',
    description: 'overview.group.inventoryDescription',
    metrics: [
      'totalProducts',
      'totalWarehouses',
      'lowStock',
      'outOfStock',
      'expiredProducts',
      'totalDiscounts'
    ]
  },
  {
    title: 'overview.group.partners',
    description: 'overview.group.partnersDescription',
    metrics: [
      'totalCustomers',
      'totalSuppliers',
      'customerCards',
      'activeCustomerCards',
      'giftCards',
      'totalDebt'
    ]
  },
  {
    title: 'overview.group.operations',
    description: 'overview.group.operationsDescription',
    metrics: [
      'totalSales',
      'totalPurchases',
      'salesReturns',
      'returnAmount',
      'pendingReturns',
      'expenseAmount'
    ]
  }
];

interface OverviewStatsProps {
  metrics: OverviewMetric[];
}

export function OverviewStats({ metrics }: OverviewStatsProps) {
  const { locale, t } = useI18n();
  const metricsById = useMemo(
    () => new Map(metrics.map((metric) => [metric.id, metric])),
    [metrics]
  );
  const visibleGroups = useMemo(
    () =>
      metricGroups
        .map((group) => ({
          ...group,
          metrics: group.metrics.filter((metricId) => metricsById.has(metricId))
        }))
        .filter((group) => group.metrics.length > 0),
    [metricsById]
  );

  function getValue(metric: OverviewMetric): string {
    return metric.format === 'currency'
      ? formatCurrency(locale, metric.value)
      : formatNumber(locale, metric.value);
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {primaryMetrics.map((metricId, index) => {
          const metric = metricsById.get(metricId);
          if (!metric) return null;

          const presentation = metricPresentation[metricId];
          const Icon = Icons[presentation.icon];

          const card = (
            <Card className='h-full min-w-0 will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out group-hover/stat:-translate-y-1 group-hover/stat:border-primary/25 group-hover/stat:bg-muted/20 group-hover/stat:shadow-lg group-hover/stat:ring-primary/25 motion-reduce:translate-none motion-reduce:transition-none'>
              <CardHeader>
                <CardDescription>{t(presentation.label)}</CardDescription>
                <CardTitle className='truncate text-2xl font-semibold tabular-nums transition-colors duration-300 ease-out group-hover/stat:text-primary motion-reduce:transition-none'>
                  {getValue(metric)}
                </CardTitle>
                <CardAction>
                  <Badge
                    variant='secondary'
                    className='size-9 p-0 transition-[scale,rotate] duration-300 ease-out group-hover/stat:-rotate-6 group-hover/stat:scale-110 motion-reduce:scale-100 motion-reduce:rotate-0 motion-reduce:transition-none'
                  >
                    <Icon aria-hidden='true' />
                  </Badge>
                </CardAction>
              </CardHeader>
            </Card>
          );
          const className =
            'group/stat block rounded-xl outline-none transition-[scale] duration-300 ease-out motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-reduce:scale-100 motion-reduce:transition-none';
          const style = { animationDelay: `${index * 70}ms`, animationFillMode: 'both' as const };
          return metric.href ? (
            <Link
              key={metricId}
              href={metric.href}
              aria-label={t(presentation.label)}
              className={`${className} cursor-pointer active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50`}
              style={style}
            >
              {card}
            </Link>
          ) : (
            <div key={metricId} className={className} style={style}>
              {card}
            </div>
          );
        })}
      </div>

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-3'>
        {visibleGroups.map((group, index) => {
          const href = group.metrics
            .map((metricId) => metricsById.get(metricId)?.href)
            .find(Boolean);
          const card = (
            <Card className='h-full will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out group-hover/stat:-translate-y-1 group-hover/stat:border-primary/25 group-hover/stat:bg-muted/20 group-hover/stat:shadow-lg group-hover/stat:ring-primary/25 motion-reduce:translate-none motion-reduce:transition-none'>
              <CardHeader>
                <CardTitle>{t(group.title)}</CardTitle>
                <CardDescription>{t(group.description)}</CardDescription>
                {href && (
                  <CardAction>
                    <Icons.arrowRight
                      aria-hidden='true'
                      className='text-muted-foreground transition-[translate,color] duration-300 ease-out group-hover/stat:translate-x-1.5 group-hover/stat:text-primary motion-reduce:translate-none motion-reduce:transition-none'
                    />
                  </CardAction>
                )}
              </CardHeader>
              <CardContent>
                <ItemGroup className='gap-1'>
                  {group.metrics.map((metricId) => {
                    const metric = metricsById.get(metricId);
                    if (!metric) return null;

                    const presentation = metricPresentation[metricId];
                    const Icon = Icons[presentation.icon];

                    return (
                      <Item
                        key={metricId}
                        size='sm'
                        variant='default'
                        className='group/item rounded-lg px-2 transition-[translate,background-color] duration-200 ease-out hover:translate-x-1 hover:bg-muted/70 motion-reduce:translate-none motion-reduce:transition-none'
                      >
                        <ItemMedia variant='icon'>
                          <Badge
                            variant='secondary'
                            className='size-7 p-0 transition-[scale,rotate,background-color,color] duration-200 ease-out group-hover/item:rotate-3 group-hover/item:scale-110 group-hover/item:bg-primary group-hover/item:text-primary-foreground motion-reduce:scale-100 motion-reduce:rotate-0 motion-reduce:transition-none'
                          >
                            <Icon aria-hidden='true' />
                          </Badge>
                        </ItemMedia>
                        <ItemContent className='min-w-0'>
                          <ItemTitle className='line-clamp-1 transition-colors duration-200 group-hover/item:text-primary motion-reduce:transition-none'>
                            {t(presentation.label)}
                          </ItemTitle>
                        </ItemContent>
                        <ItemActions>
                          <span className='font-semibold tabular-nums transition-[translate,color] duration-200 group-hover/item:translate-x-0.5 group-hover/item:text-primary motion-reduce:translate-none motion-reduce:transition-none'>
                            {getValue(metric)}
                          </span>
                        </ItemActions>
                      </Item>
                    );
                  })}
                </ItemGroup>
              </CardContent>
            </Card>
          );
          const className =
            'group/stat block rounded-xl outline-none transition-[scale] duration-300 ease-out motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-reduce:scale-100 motion-reduce:transition-none';
          const style = {
            animationDelay: `${(primaryMetrics.length + index) * 70}ms`,
            animationFillMode: 'both' as const
          };
          return href ? (
            <Link
              key={group.title}
              href={href}
              aria-label={t(group.title)}
              className={`${className} cursor-pointer active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50`}
              style={style}
            >
              {card}
            </Link>
          ) : (
            <div key={group.title} className={className} style={style}>
              {card}
            </div>
          );
        })}
      </div>
    </div>
  );
}
