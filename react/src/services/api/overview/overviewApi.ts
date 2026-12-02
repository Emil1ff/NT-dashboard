import type { OverviewData } from './overviewTypes';
import { posRequest, PosApiError } from '@services/api/pos/posClient';
import { number, record, rows, text } from '@services/api/pos/posPayload';

const metricFields: Array<
  [import('./overviewTypes').OverviewMetricId, string, 'number' | 'currency']
> = [
  ['totalProducts', 'total_product', 'number'],
  ['totalSuppliers', 'total_supplier', 'number'],
  ['totalCustomers', 'total_customer', 'number'],
  ['totalSales', 'total_sale', 'number'],
  ['totalPurchases', 'total_purchase', 'number'],
  ['salesAmount', 'total_sale_amount', 'currency'],
  ['purchaseAmount', 'total_purchase_amount', 'currency'],
  ['expenseAmount', 'total_expenses_amount', 'currency'],
  ['salesReturns', 'total_sale_return', 'number'],
  ['pendingReturns', 'total_pending_sale_return_request', 'number'],
  ['totalWarehouses', 'total_warehouse', 'number'],
  ['totalDiscounts', 'total_active_coupon', 'number'],
  ['customerCards', 'total_customer_cards', 'number'],
  ['giftCards', 'total_gift_cards', 'number'],
  ['activeCustomerCards', 'total_active_customer_cards', 'number']
];

async function optionalDashboard(path: string): Promise<unknown> {
  try {
    return await posRequest(path);
  } catch (error) {
    if (error instanceof PosApiError && error.statusCode === 403) return {};
    throw error;
  }
}

export async function getOverview(): Promise<OverviewData> {
  const summaryData = await posRequest<unknown>('api/v100/admin/home-page');
  const summary = record(summaryData);
  const projection = record(summary.overview);
  const serverSections = record(projection.sections);
  const hasServerProjection = Array.isArray(projection.metrics);
  const projectedMetrics = rows(projection.metrics)
    .map((item) => {
      const metricId = text(item.id) as import('./overviewTypes').OverviewMetricId;
      if (!metricFields.some(([known]) => known === metricId)) return null;
      return {
        id: metricId,
        value: number(item.value),
        format: item.format === 'currency' ? ('currency' as const) : ('number' as const),
        href: text(item.href) || undefined
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const metrics = hasServerProjection
    ? projectedMetrics
    : metricFields
        .filter(([, key]) => summary[key] !== undefined)
        .map(([id, key, format]) => ({ id, value: number(summary[key]), format }));
  const salesChart = hasServerProjection ? serverSections.sales_chart === true : true;
  const topProducts = hasServerProjection ? serverSections.top_products === true : true;
  const [chartData, topData] = await Promise.all([
    salesChart ? optionalDashboard('api/v100/admin/sale-chart-data') : Promise.resolve({}),
    topProducts
      ? optionalDashboard(
          serverSections.top_products_all_time === true
            ? 'api/v100/admin/top-product?period=all-time'
            : 'api/v100/admin/top-product'
        )
      : Promise.resolve({})
  ]);
  const chart = record(chartData);
  const sales = Array.isArray(chart.graph_data) ? chart.graph_data : [];
  return {
    metrics,
    monthlySales: Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      sales: number(sales[index]),
      purchases: 0
    })),
    salesByChannel: [],
    topProducts: rows(topData).map((item) => ({
      id: text(item.id),
      code: text(item.sku ?? item.code),
      name: text(item.name),
      category: text(item.category),
      quantity: number(item.quantity ?? item.total_sold ?? item.total_sale),
      purchasePrice: number(item.purchase_price ?? item.price),
      salePrice: number(item.sale_price ?? item.customer_buying_price ?? item.price)
    })),
    sections: {
      salesChart,
      salesChannel: false,
      financialMetrics: metrics.some((metric) =>
        ['salesAmount', 'purchaseAmount', 'expenseAmount', 'totalIncome', 'receivables'].includes(
          metric.id
        )
      ),
      inventoryAlerts: metrics.some((metric) =>
        ['totalProducts', 'totalWarehouses', 'expiredProducts', 'outOfStock', 'lowStock'].includes(
          metric.id
        )
      ),
      topProducts
    },
    generatedAt: new Date().toISOString()
  };
}
