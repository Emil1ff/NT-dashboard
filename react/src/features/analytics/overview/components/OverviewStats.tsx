'use client';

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
import type {
  OverviewCardDestination,
  OverviewCardLayout,
  OverviewMetric,
  OverviewMetricId
} from '@services/api/overview/overviewTypes';

interface MetricPresentation {
  label: TranslationKey;
  icon: keyof typeof Icons;
}

export const overviewMetricPresentation: Record<OverviewMetricId, MetricPresentation> = {
  totalProducts: { label: 'overview.metric.totalProducts', icon: 'product' },
  totalSuppliers: { label: 'overview.metric.totalSuppliers', icon: 'suppliers' },
  totalCustomers: { label: 'overview.metric.totalCustomers', icon: 'customers' },
  totalSales: { label: 'overview.metric.totalSales', icon: 'reports' },
  totalPurchases: { label: 'overview.metric.totalPurchases', icon: 'purchases' },
  totalExpenses: { label: 'overview.metric.totalExpenses', icon: 'accounting' },
  totalIncome: { label: 'overview.metric.totalIncome', icon: 'trendingUp' },
  salesAmount: { label: 'overview.metric.salesAmount', icon: 'billing' },
  purchaseAmount: { label: 'overview.metric.purchaseAmount', icon: 'inventory' },
  expenseAmount: { label: 'overview.metric.expenseAmount', icon: 'accounting' },
  salesReturns: { label: 'overview.metric.salesReturns', icon: 'salesReturn' },
  returnRequests: { label: 'overview.metric.returnRequests', icon: 'salesReturn' },
  returnAmount: { label: 'overview.metric.returnAmount', icon: 'salesReturn' },
  pendingReturns: { label: 'overview.metric.pendingReturns', icon: 'clock' },
  totalDebt: { label: 'overview.metric.totalDebt', icon: 'creditCard' },
  expiredProducts: { label: 'overview.metric.expiredProducts', icon: 'warning' },
  outOfStock: { label: 'overview.metric.outOfStock', icon: 'eyeOff' },
  lowStock: { label: 'overview.metric.lowStock', icon: 'alertCircle' },
  totalStock: { label: 'overview.metric.totalStock', icon: 'inventory' },
  totalProductCategories: { label: 'overview.metric.totalProductCategories', icon: 'product' },
  ownInvoices: { label: 'overview.metric.ownInvoices', icon: 'reports' },
  ownSalesAmount: { label: 'overview.metric.ownSalesAmount', icon: 'billing' },
  totalWarehouses: { label: 'overview.metric.totalWarehouses', icon: 'warehouse' },
  totalDiscounts: { label: 'overview.metric.totalDiscounts', icon: 'marketing' },
  customerCards: { label: 'overview.metric.customerCards', icon: 'account' },
  giftCards: { label: 'overview.metric.giftCards', icon: 'billing' },
  activeCustomerCards: { label: 'overview.metric.activeCustomerCards', icon: 'badgeCheck' },
  activeGiftCards: { label: 'overview.metric.activeGiftCards', icon: 'badgeCheck' },
  totalPayables: { label: 'overview.metric.totalPayables', icon: 'creditCard' },
  receivables: { label: 'overview.metric.receivables', icon: 'trendingUp' }
};

const topMetrics = new Set<OverviewMetricId>([
  'salesAmount',
  'purchaseAmount',
  'expenseAmount',
  'totalPayables'
]);

const otherMetrics = new Set<OverviewMetricId>([
  'totalProductCategories',
  'totalWarehouses',
  'totalDiscounts',
  'customerCards',
  'giftCards',
  'activeCustomerCards',
  'activeGiftCards'
]);

const periodMetrics = new Set<OverviewMetricId>(['salesAmount']);
const currentStateMetrics = new Set<OverviewMetricId>([
  'totalProducts',
  'totalSuppliers',
  'totalCustomers',
  'totalStock',
  'totalProductCategories',
  'totalWarehouses',
  'totalDiscounts',
  'customerCards',
  'giftCards',
  'activeCustomerCards',
  'activeGiftCards',
  'totalPayables'
]);

export function defaultOverviewCardDestination(
  metricId: OverviewMetricId
): OverviewCardDestination {
  if (topMetrics.has(metricId)) return 'top';
  if (otherMetrics.has(metricId)) return 'other';
  return 'panel';
}

interface OverviewStatsProps {
  metrics: OverviewMetric[];
  layout?: OverviewCardLayout;
}

interface MetricCardProps {
  metric: OverviewMetric;
  index: number;
  compact?: boolean;
}

function MetricCard({ metric, index, compact = false }: MetricCardProps) {
  const { locale, t } = useI18n();
  const presentation = overviewMetricPresentation[metric.id];
  const Icon = Icons[presentation.icon];
  const value =
    metric.format === 'currency'
      ? formatCurrency(locale, metric.value)
      : formatNumber(locale, metric.value);
  const periodLabel = periodMetrics.has(metric.id)
    ? 'overview.period.changes'
    : currentStateMetrics.has(metric.id)
      ? 'overview.period.current'
      : 'overview.period.all';
  const card = (
    <Card className='h-full min-w-0 will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out group-hover/stat:-translate-y-1 group-hover/stat:border-primary/25 group-hover/stat:bg-muted/20 group-hover/stat:shadow-lg group-hover/stat:ring-primary/25 motion-reduce:translate-none motion-reduce:transition-none'>
      <CardHeader className={compact ? 'gap-1.5' : undefined}>
        <CardDescription className='line-clamp-2'>{t(presentation.label)}</CardDescription>
        <CardTitle
          className={`${compact ? 'text-xl' : 'text-2xl'} truncate font-semibold tabular-nums transition-colors duration-300 ease-out group-hover/stat:text-primary motion-reduce:transition-none`}
        >
          {value}
        </CardTitle>
        <CardAction>
          <Badge
            variant='secondary'
            className={`${compact ? 'size-8' : 'size-9'} p-0 transition-[scale,rotate] duration-300 ease-out group-hover/stat:-rotate-6 group-hover/stat:scale-110 motion-reduce:scale-100 motion-reduce:rotate-0 motion-reduce:transition-none`}
          >
            <Icon aria-hidden='true' />
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Badge variant={periodMetrics.has(metric.id) ? 'secondary' : 'outline'}>
          {t(periodLabel)}
        </Badge>
      </CardContent>
    </Card>
  );
  const className =
    'group/stat block rounded-xl outline-none transition-[scale] duration-300 ease-out motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-reduce:scale-100 motion-reduce:transition-none';
  const style = { animationDelay: `${index * 45}ms`, animationFillMode: 'both' as const };

  return metric.href ? (
    <Link
      href={metric.href}
      aria-label={t(presentation.label)}
      className={`${className} cursor-pointer active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50`}
      style={style}
    >
      {card}
    </Link>
  ) : (
    <div className={className} style={style}>
      {card}
    </div>
  );
}

function MetricSection({
  title,
  description,
  metrics,
  offset
}: {
  title: TranslationKey;
  description: TranslationKey;
  metrics: OverviewMetric[];
  offset: number;
}) {
  const { t } = useI18n();
  if (metrics.length === 0) return null;

  return (
    <Card>
      <CardHeader className='border-b'>
        <CardTitle className='flex items-center gap-2'>
          {t(title)}
          <Badge variant='secondary'>{metrics.length}</Badge>
        </CardTitle>
        <CardDescription>{t(description)}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {metrics.map((metric, index) => (
            <MetricCard key={metric.id} metric={metric} index={offset + index} compact />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function OverviewStats({ metrics, layout = {} }: OverviewStatsProps) {
  const grouped = metrics.reduce<Record<OverviewCardDestination, OverviewMetric[]>>(
    (result, metric) => {
      const destination = layout[metric.id] ?? defaultOverviewCardDestination(metric.id);
      result[destination].push(metric);
      return result;
    },
    { top: [], panel: [], other: [] }
  );

  return (
    <div className='flex flex-col gap-4'>
      {grouped.top.length > 0 && (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {grouped.top.map((metric, index) => (
            <MetricCard key={metric.id} metric={metric} index={index} />
          ))}
        </div>
      )}
      <MetricSection
        title='overview.cards.panel'
        description='overview.cards.panelDescription'
        metrics={grouped.panel}
        offset={grouped.top.length}
      />
      <MetricSection
        title='overview.cards.other'
        description='overview.cards.otherDescription'
        metrics={grouped.other}
        offset={grouped.top.length + grouped.panel.length}
      />
    </div>
  );
}
