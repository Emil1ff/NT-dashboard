import type { OverviewData } from '@services/api/overview/overviewTypes';
import { FinancialMetricsChart } from './FinancialMetricsChart';
import { InventoryAlertsChart } from './InventoryAlertsChart';
import { SalesChannelChart } from './SalesChannelChart';
import { SalesTrendChart } from './SalesTrendChart';

export default function OverviewCharts({ data }: { data: OverviewData }) {
  return (
    <>
      {(data.sections.salesChart ||
        data.sections.allTimeSalesChart ||
        data.sections.salesChannel) && (
        <div
          className='grid grid-cols-1 gap-4 xl:grid-cols-2 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-300'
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
          className='grid grid-cols-1 gap-4 xl:grid-cols-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-300'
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
    </>
  );
}
