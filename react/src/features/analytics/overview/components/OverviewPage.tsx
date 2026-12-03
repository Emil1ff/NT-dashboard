'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import PageContainer from '@core/layout/PageContainer';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import { hydrateOverview, selectOverviewData } from '@core/store/slices/overviewSlice';
import { getOverview } from '@services/api/overview/overviewApi';
import type {
  OverviewCardDestination,
  OverviewCardLayout,
  OverviewPeriodFilter,
  OverviewPeriodMode
} from '@services/api/overview/overviewTypes';
import { OverviewStats } from './OverviewStats';
import { OverviewControls } from './OverviewControls';
import { FinancialMetricsChart } from './FinancialMetricsChart';
import { InventoryAlertsChart } from './InventoryAlertsChart';
import { SalesChannelChart } from './SalesChannelChart';
import { SalesTrendChart } from './SalesTrendChart';
import { TopProductsTable } from './TopProductsTable';
import { LatestSalesTable } from './LatestSalesTable';
import { useOverviewInitialData } from '../providers/OverviewProvider';

const periodModes = new Set<OverviewPeriodMode>(['today', 'month', 'custom', 'all']);
const cardDestinations = new Set<OverviewCardDestination>(['top', 'panel', 'other']);

function dateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function periodRange(mode: OverviewPeriodMode): OverviewPeriodFilter {
  if (mode === 'all') return { mode };
  const now = new Date();
  if (mode === 'today') {
    const today = dateInputValue(now);
    return { mode, fromDate: today, toDate: today };
  }
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  return { mode, fromDate: dateInputValue(from), toDate: dateInputValue(now) };
}

function savedCardLayout(preferenceKey: string | null): OverviewCardLayout {
  if (!preferenceKey || typeof window === 'undefined') return {};
  try {
    const value = JSON.parse(localStorage.getItem(`${preferenceKey}:cards`) ?? '{}') as Record<
      string,
      unknown
    > | null;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, OverviewCardDestination] =>
          typeof entry[1] === 'string' && cardDestinations.has(entry[1] as OverviewCardDestination)
      )
    ) as OverviewCardLayout;
  } catch {
    return {};
  }
}

function savedPeriodFilter(preferenceKey: string | null): OverviewPeriodFilter {
  if (!preferenceKey || typeof window === 'undefined') return { mode: 'all' };
  try {
    const value = JSON.parse(
      sessionStorage.getItem(`${preferenceKey}:period`) ?? '{}'
    ) as Partial<OverviewPeriodFilter>;
    if (!value.mode || !periodModes.has(value.mode)) return { mode: 'all' };
    if (value.mode !== 'custom') return periodRange(value.mode);
    if (!value.fromDate || !value.toDate || value.fromDate > value.toDate) {
      return { mode: 'all' };
    }
    return { mode: value.mode, fromDate: value.fromDate, toDate: value.toDate };
  } catch {
    return { mode: 'all' };
  }
}

export function Overview() {
  const { t } = useI18n();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const { selectedBranch } = usePosBranch();
  const initialData = useOverviewInitialData();
  const data = useAppSelector(selectOverviewData) ?? initialData;
  const [loading, setLoading] = useState(false);
  const preferenceKey = useMemo(
    () => (user ? `overview-preferences:${String(user.id)}:${String(selectedBranch.id)}` : null),
    [selectedBranch.id, user]
  );
  const storedLayout = useMemo(() => savedCardLayout(preferenceKey), [preferenceKey]);
  const storedPeriod = useMemo(() => savedPeriodFilter(preferenceKey), [preferenceKey]);
  const [layoutOverride, setLayoutOverride] = useState<OverviewCardLayout | null>(null);
  const [periodOverride, setPeriodOverride] = useState<OverviewPeriodFilter | null>(null);
  const [customDates, setCustomDates] = useState<{ fromDate: string; toDate: string } | null>(null);
  const layout = layoutOverride ?? storedLayout;
  const activePeriod = periodOverride ?? storedPeriod;
  const period = activePeriod.mode;
  const fromDate =
    period === 'custom'
      ? (customDates?.fromDate ?? activePeriod.fromDate ?? '')
      : (activePeriod.fromDate ?? '');
  const toDate =
    period === 'custom'
      ? (customDates?.toDate ?? activePeriod.toDate ?? '')
      : (activePeriod.toDate ?? '');

  const loadPeriod = useCallback(
    async (filter: OverviewPeriodFilter) => {
      setLoading(true);
      try {
        dispatch(hydrateOverview(await getOverview(filter)));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        toast.error(t('overview.loadError', { message }));
      } finally {
        setLoading(false);
      }
    },
    [dispatch, t]
  );

  useEffect(() => {
    if (!preferenceKey || storedPeriod.mode === 'all') return;
    const timeout = window.setTimeout(() => void loadPeriod(storedPeriod), 0);
    return () => window.clearTimeout(timeout);
  }, [loadPeriod, preferenceKey, storedPeriod]);

  function persistPeriod(filter: OverviewPeriodFilter) {
    if (!preferenceKey) return;
    sessionStorage.setItem(`${preferenceKey}:period`, JSON.stringify(filter));
  }

  function handlePeriodChange(mode: OverviewPeriodMode) {
    if (mode === 'custom') {
      setPeriodOverride({ mode, fromDate: fromDate || undefined, toDate: toDate || undefined });
      return;
    }
    const filter = periodRange(mode);
    setPeriodOverride(filter);
    persistPeriod(filter);
    void loadPeriod(filter);
  }

  function handleCustomPeriodApply() {
    if (!fromDate || !toDate || fromDate > toDate) return;
    const filter: OverviewPeriodFilter = { mode: 'custom', fromDate, toDate };
    setPeriodOverride(filter);
    setCustomDates({ fromDate, toDate });
    persistPeriod(filter);
    void loadPeriod(filter);
  }

  function handleLayoutChange(nextLayout: OverviewCardLayout) {
    setLayoutOverride(nextLayout);
    if (!preferenceKey) return;
    localStorage.setItem(`${preferenceKey}:cards`, JSON.stringify(nextLayout));
  }

  return (
    <PageContainer pageTitle={t('overview.title')}>
      <div className='flex flex-col gap-6'>
        <OverviewControls
          period={period}
          fromDate={fromDate}
          toDate={toDate}
          loading={loading}
          metrics={data.metrics}
          layout={layout}
          onPeriodChange={handlePeriodChange}
          onFromDateChange={(value) => setCustomDates({ fromDate: value, toDate })}
          onToDateChange={(value) => setCustomDates({ fromDate, toDate: value })}
          onCustomPeriodApply={handleCustomPeriodApply}
          onLayoutChange={handleLayoutChange}
        />
        <div className={loading ? 'pointer-events-none opacity-60 transition-opacity' : undefined}>
          <OverviewStats metrics={data.metrics} layout={layout} />
        </div>
        {(data.sections.salesChart ||
          data.sections.allTimeSalesChart ||
          data.sections.salesChannel) && (
          <div
            className='grid grid-cols-1 gap-4 xl:grid-cols-2 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
            style={{ animationDelay: '490ms', animationFillMode: 'both' }}
          >
            {data.sections.salesChart && <SalesTrendChart data={data.monthlySales} />}
            {data.sections.allTimeSalesChart && (
              <SalesTrendChart
                data={data.allTimeMonthlySales}
                titleKey='overview.allTimeSalesTrend'
                descriptionKey='overview.allTimeSalesTrendDescription'
              />
            )}
            {data.sections.salesChannel && <SalesChannelChart data={data.salesByChannel} />}
          </div>
        )}
        {(data.sections.financialMetrics || data.sections.inventoryAlerts) && (
          <div
            className='grid grid-cols-1 gap-4 xl:grid-cols-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
            style={{ animationDelay: '560ms', animationFillMode: 'both' }}
          >
            {data.sections.financialMetrics && (
              <div className={data.sections.inventoryAlerts ? 'xl:col-span-3' : 'xl:col-span-5'}>
                <FinancialMetricsChart metrics={data.metrics} />
              </div>
            )}
            {data.sections.inventoryAlerts && (
              <div className={data.sections.financialMetrics ? 'xl:col-span-2' : 'xl:col-span-5'}>
                <InventoryAlertsChart metrics={data.metrics} />
              </div>
            )}
          </div>
        )}
        {(data.sections.topProducts || data.sections.topProductsAllTime) && (
          <div
            className='grid grid-cols-1 gap-4 xl:grid-cols-2 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
            style={{ animationDelay: '630ms', animationFillMode: 'both' }}
          >
            {data.sections.topProducts && (
              <TopProductsTable
                products={data.topProducts}
                titleKey='overview.topProductsCurrent'
                descriptionKey='overview.topProductsCurrentDescription'
              />
            )}
            {data.sections.topProductsAllTime && (
              <TopProductsTable
                products={data.topProductsAllTime}
                titleKey='overview.topProductsAllTime'
                descriptionKey='overview.topProductsAllTimeDescription'
              />
            )}
          </div>
        )}
        {data.sections.latestSales && (
          <div
            className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
            style={{ animationDelay: '700ms', animationFillMode: 'both' }}
          >
            <LatestSalesTable sales={data.latestSales} columns={data.latestSaleColumns} />
          </div>
        )}
      </div>
    </PageContainer>
  );
}
