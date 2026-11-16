'use client';

import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectOverviewData } from '@core/store/slices/overviewSlice';
import { OverviewStats } from './OverviewStats';
import { FinancialMetricsChart } from './FinancialMetricsChart';
import { InventoryAlertsChart } from './InventoryAlertsChart';
import { SalesChannelChart } from './SalesChannelChart';
import { SalesTrendChart } from './SalesTrendChart';
import { TopProductsTable } from './TopProductsTable';
import { useOverviewInitialData } from '../providers/OverviewProvider';

export function Overview() {
  const { t } = useI18n();
  const initialData = useOverviewInitialData();
  const data = useAppSelector(selectOverviewData) ?? initialData;

  return (
    <PageContainer pageTitle={t('overview.title')}>
      <div className='flex flex-col gap-6'>
        <OverviewStats metrics={data.metrics} />
        <div
          className='grid grid-cols-1 gap-4 xl:grid-cols-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
          style={{ animationDelay: '490ms', animationFillMode: 'both' }}
        >
          <div className='xl:col-span-2'>
            <SalesTrendChart data={data.monthlySales} />
          </div>
          <SalesChannelChart data={data.salesByChannel} />
        </div>
        <div
          className='grid grid-cols-1 gap-4 xl:grid-cols-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
          style={{ animationDelay: '560ms', animationFillMode: 'both' }}
        >
          <div className='xl:col-span-3'>
            <FinancialMetricsChart metrics={data.metrics} />
          </div>
          <div className='xl:col-span-2'>
            <InventoryAlertsChart metrics={data.metrics} />
          </div>
        </div>
        <div
          className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
          style={{ animationDelay: '630ms', animationFillMode: 'both' }}
        >
          <TopProductsTable products={data.topProducts} />
        </div>
      </div>
    </PageContainer>
  );
}
