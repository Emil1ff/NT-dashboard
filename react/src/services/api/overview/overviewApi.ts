import { overviewMock } from './overviewMock';
import type { OverviewData } from './overviewTypes';
import { isPosConfigured, posRequest, PosApiError } from '@services/api/pos/posClient';
import { number, record, rows, text } from '@services/api/pos/posPayload';

const metricFields: Array<[import('./overviewTypes').OverviewMetricId, string, 'number' | 'currency']> = [
  ['totalProducts', 'total_product', 'number'], ['totalSuppliers', 'total_supplier', 'number'],
  ['totalCustomers', 'total_customer', 'number'], ['totalSales', 'total_sale', 'number'],
  ['totalPurchases', 'total_purchase', 'number'], ['salesAmount', 'total_sale_amount', 'currency'],
  ['purchaseAmount', 'total_purchase_amount', 'currency'], ['expenseAmount', 'total_expenses_amount', 'currency'],
  ['salesReturns', 'total_sale_return', 'number'], ['pendingReturns', 'total_pending_sale_return_request', 'number'],
  ['totalWarehouses', 'total_warehouse', 'number'], ['totalDiscounts', 'total_active_coupon', 'number'],
  ['customerCards', 'total_customer_cards', 'number'], ['giftCards', 'total_gift_cards', 'number'],
  ['activeCustomerCards', 'total_active_customer_cards', 'number']
];

async function optionalDashboard(path: string): Promise<unknown> {
  try { return await posRequest(path); }
  catch (error) { if (error instanceof PosApiError && error.statusCode === 403) return {}; throw error; }
}

export async function getOverview(): Promise<OverviewData> {
  if (isPosConfigured()) {
    const [summaryData, chartData, topData] = await Promise.all([
      posRequest<unknown>('api/v100/admin/home-page'),
      optionalDashboard('api/v100/admin/sale-chart-data'),
      optionalDashboard('api/v100/admin/top-product')
    ]);
    const summary = record(summaryData);
    const chart = record(chartData);
    const sales = Array.isArray(chart.graph_data) ? chart.graph_data : [];
    return {
      metrics: metricFields.filter(([, key]) => summary[key] !== undefined).map(([id, key, format]) => ({
        id, value: number(summary[key]), format
      })),
      monthlySales: Array.from({ length: 12 }, (_, index) => ({
        month: index + 1, sales: number(sales[index]), purchases: 0
      })),
      salesByChannel: [],
      topProducts: rows(topData).map((item) => ({
        id: text(item.id), code: text(item.sku ?? item.code), name: text(item.name),
        category: text(item.category), quantity: number(item.quantity ?? item.total_sold),
        purchasePrice: number(item.purchase_price), salePrice: number(item.sale_price)
      })),
      generatedAt: new Date().toISOString()
    };
  }
  return structuredClone(overviewMock);
}
