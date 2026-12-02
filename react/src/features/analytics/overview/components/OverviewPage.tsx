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
        {(data.sections.salesChart || data.sections.salesChannel) && (
          <div
            className='grid grid-cols-1 gap-4 xl:grid-cols-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
            style={{ animationDelay: '490ms', animationFillMode: 'both' }}
          >
            {data.sections.salesChart && (
              <div className={data.sections.salesChannel ? 'xl:col-span-2' : 'xl:col-span-3'}>
                <SalesTrendChart data={data.monthlySales} />
              </div>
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
        {data.sections.topProducts && (
          <div
            className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500'
            style={{ animationDelay: '630ms', animationFillMode: 'both' }}
          >
            <TopProductsTable products={data.topProducts} />
          </div>
        )}
      </div>
    </PageContainer>
  );
}
