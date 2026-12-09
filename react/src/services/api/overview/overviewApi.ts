import type {
  LatestSale,
  LatestSaleColumn,
  OverviewPeriodFilter,
  OverviewData,
  OverviewMetric,
  OverviewMetricId,
  TopProduct
} from './overviewTypes';
import { posRequest } from '@services/api/pos/posClient';
import { number, record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

interface DashboardMetricDefinition {
  id: OverviewMetricId;
  key: string;
  format: OverviewMetric['format'];
  field: string;
  destination: string;
  href: string;
}

const metricDefinitions: DashboardMetricDefinition[] = [
  {
    id: 'totalProducts',
    key: 'total_product',
    format: 'number',
    field: 'product_count',
    destination: 'products.view',
    href: '/dashboard/product'
  },
  {
    id: 'totalSuppliers',
    key: 'total_supplier',
    format: 'number',
    field: 'supplier_count',
    destination: 'suppliers.view',
    href: '/dashboard/suppliers'
  },
  {
    id: 'totalCustomers',
    key: 'total_customer',
    format: 'number',
    field: 'customer_count',
    destination: 'customers.view',
    href: '/dashboard/customers'
  },
  {
    id: 'totalSales',
    key: 'total_sale',
    format: 'number',
    field: 'sale_count',
    destination: 'invoices.view',
    href: '/dashboard/accounting/sales'
  },
  {
    id: 'totalPurchases',
    key: 'total_purchase',
    format: 'number',
    field: 'purchase_count',
    destination: 'purchases.view',
    href: '/dashboard/purchases/list'
  },
  {
    id: 'totalExpenses',
    key: 'total_expenses',
    format: 'number',
    field: 'expense_count',
    destination: 'expenses.view',
    href: '/dashboard/accounting/expenses'
  },
  {
    id: 'salesAmount',
    key: 'total_sale_amount',
    format: 'currency',
    field: 'sales_total',
    destination: 'invoices.view',
    href: '/dashboard/accounting/sales'
  },
  {
    id: 'purchaseAmount',
    key: 'total_purchase_amount',
    format: 'currency',
    field: 'purchase_total',
    destination: 'purchases.view',
    href: '/dashboard/purchases/list'
  },
  {
    id: 'expenseAmount',
    key: 'total_expenses_amount',
    format: 'currency',
    field: 'expense_total',
    destination: 'expenses.view',
    href: '/dashboard/accounting/expenses'
  },
  {
    id: 'salesReturns',
    key: 'total_sale_return',
    format: 'number',
    field: 'sale_return_count',
    destination: 'sales_returns.view',
    href: '/dashboard/sales-returns/list'
  },
  {
    id: 'returnRequests',
    key: 'total_sale_return_request',
    format: 'number',
    field: 'sale_return_request_count',
    destination: 'sales_return_requests.view',
    href: '/dashboard/sales-returns/requests'
  },
  {
    id: 'pendingReturns',
    key: 'total_pending_sale_return_request',
    format: 'number',
    field: 'pending_return_request_count',
    destination: 'sales_return_requests.view',
    href: '/dashboard/sales-returns/requests'
  },
  {
    id: 'totalStock',
    key: 'total_stock',
    format: 'number',
    field: 'stock_count',
    destination: 'products.view',
    href: '/dashboard/product'
  },
  {
    id: 'totalProductCategories',
    key: 'total_product_category',
    format: 'number',
    field: 'product_category_count',
    destination: 'product_categories.view',
    href: '/dashboard/product/categories'
  },
  {
    id: 'ownInvoices',
    key: 'invoice_created_by_auth_user',
    format: 'number',
    field: 'auth_invoice_count',
    destination: 'invoices.view',
    href: '/dashboard/accounting/sales'
  },
  {
    id: 'ownSalesAmount',
    key: 'total_sale_by_auth_user',
    format: 'currency',
    field: 'auth_sale_total',
    destination: 'invoices.view',
    href: '/dashboard/accounting/sales'
  },
  {
    id: 'totalWarehouses',
    key: 'total_warehouse',
    format: 'number',
    field: 'warehouse_count',
    destination: 'warehouses.list',
    href: '/dashboard/warehouse/warehouses'
  },
  {
    id: 'totalDiscounts',
    key: 'total_active_coupon',
    format: 'number',
    field: 'coupon_count',
    destination: 'coupons.view',
    href: '/dashboard/marketing/coupons'
  },
  {
    id: 'customerCards',
    key: 'total_customer_cards',
    format: 'number',
    field: 'customer_card_count',
    destination: 'customer_cards.view',
    href: '/dashboard/marketing/customer-cards'
  },
  {
    id: 'giftCards',
    key: 'total_gift_cards',
    format: 'number',
    field: 'gift_card_count',
    destination: 'gift_cards.view',
    href: '/dashboard/marketing/gift-cards'
  },
  {
    id: 'activeCustomerCards',
    key: 'total_active_customer_cards',
    format: 'number',
    field: 'active_customer_card_count',
    destination: 'customer_cards.view',
    href: '/dashboard/marketing/customer-cards'
  },
  {
    id: 'activeGiftCards',
    key: 'total_active_gift_cards',
    format: 'number',
    field: 'active_gift_card_count',
    destination: 'gift_cards.view',
    href: '/dashboard/marketing/gift-cards'
  },
  {
    id: 'totalPayables',
    key: 'dashboard_total_payables',
    format: 'currency',
    field: 'total_payables',
    destination: 'cashbox_payables.view',
    href: '/dashboard/accounting/payables'
  }
];

const latestSaleDefinitions: Array<{
  column: LatestSaleColumn;
  field: string;
  key: string;
}> = [
  { column: 'rowNumber', field: 'row_number', key: 'row_number' },
  { column: 'invoiceId', field: 'invoice_id', key: 'id' },
  { column: 'date', field: 'date', key: 'date' },
  { column: 'customer', field: 'customer_identity', key: 'customer' },
  { column: 'total', field: 'latest_sales_total', key: 'total' },
  { column: 'paid', field: 'payment_total', key: 'total_paid' },
  { column: 'paymentType', field: 'payment_type', key: 'payment_type' },
  { column: 'status', field: 'status', key: 'status' }
];

function topProducts(value: unknown): TopProduct[] {
  return rows(value).map((item) => ({
    id: text(item.id),
    code: text(item.sku ?? item.code),
    name: text(item.name),
    category: text(item.category),
    salesAmount: number(item.total_sale ?? item.sales_amount)
  }));
}

function latestSales(value: unknown): LatestSale[] {
  return rows(value).map((item) => {
    const customer = record(item.customer);
    return {
      ...(item.row_number !== undefined ? { rowNumber: number(item.row_number) } : {}),
      ...(item.id !== undefined ? { invoiceId: number(item.id) } : {}),
      ...(item.date !== undefined ? { date: text(item.date).slice(0, 10) } : {}),
      ...(item.customer !== undefined
        ? { customer: text(customer.full_name ?? customer.name ?? item.customer) }
        : {}),
      ...(item.total !== undefined ? { total: number(item.total) } : {}),
      ...(item.total_paid !== undefined ? { paid: number(item.total_paid) } : {}),
      ...(item.payment_type !== undefined ? { paymentType: text(item.payment_type) } : {}),
      ...(item.status !== undefined ? { status: text(item.status) } : {})
    };
  });
}

function visibleLatestSaleColumns(projection: PosRecord, items: PosRecord[]): LatestSaleColumn[] {
  const allowedColumns = new Set<LatestSaleColumn>(
    latestSaleDefinitions.map((definition) => definition.column)
  );
  const projected = Array.isArray(projection.latest_sale_columns)
    ? projection.latest_sale_columns.filter(
        (column): column is LatestSaleColumn =>
          typeof column === 'string' && allowedColumns.has(column as LatestSaleColumn)
      )
    : [];
  if (projected.length > 0) return projected;

  return latestSaleDefinitions
    .filter((definition) => items.some((item) => item[definition.key] !== undefined))
    .map((definition) => definition.column);
}

export async function getOverview(
  period: OverviewPeriodFilter = { mode: 'all' },
  signal?: AbortSignal
): Promise<OverviewData> {
  const query = {
    cards_period: period.mode,
    cards_from: period.mode === 'custom' ? period.fromDate : undefined,
    cards_to: period.mode === 'custom' ? period.toDate : undefined,
    from_date: period.mode !== 'all' ? period.fromDate : undefined,
    to_date: period.mode !== 'all' ? period.toDate : undefined
  };
  const summaryData = await posRequest<unknown>('api/v100/admin/home-page', { query, signal });
  const summary = record(summaryData);
  const projection = record(summary.overview);
  const serverSections = record(projection.sections);
  const projectedMetrics = new Map<OverviewMetricId, OverviewMetric>();

  for (const item of rows(projection.metrics)) {
    const metricId = text(item.id) as OverviewMetricId;
    if (!metricDefinitions.some((definition) => definition.id === metricId)) continue;
    projectedMetrics.set(metricId, {
      id: metricId,
      value: number(item.value),
      format: item.format === 'currency' ? 'currency' : 'number',
      href: text(item.href) || undefined
    });
  }

  const metrics = metricDefinitions.flatMap((definition): OverviewMetric[] => {
    const projected = projectedMetrics.get(definition.id);
    return projected ? [projected] : [];
  });

  const currentSales = Array.isArray(projection.monthly_sales) ? projection.monthly_sales : [];
  const allTimeSales = Array.isArray(projection.all_time_monthly_sales)
    ? projection.all_time_monthly_sales
    : [];
  const latestRows = rows(summary.latest_sale);
  const latestSaleColumns = visibleLatestSaleColumns(projection, latestRows);

  return {
    metrics,
    monthlySales: Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      sales: number(currentSales[index]),
      purchases: 0
    })),
    allTimeMonthlySales: Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      sales: number(allTimeSales[index]),
      purchases: 0
    })),
    salesByChannel: [],
    topProducts: topProducts(projection.top_products),
    topProductsAllTime: topProducts(projection.top_products_all_time),
    latestSales: latestSales(latestRows),
    latestSaleColumns,
    sections: {
      salesChart: serverSections.sales_chart === true,
      allTimeSalesChart: serverSections.sales_chart_all_time === true,
      salesChannel: false,
      financialMetrics: metrics.some((metric) =>
        [
          'salesAmount',
          'purchaseAmount',
          'expenseAmount',
          'totalIncome',
          'receivables',
          'ownSalesAmount',
          'totalPayables'
        ].includes(metric.id)
      ),
      inventoryAlerts: metrics.some((metric) =>
        [
          'totalProducts',
          'totalWarehouses',
          'totalStock',
          'totalProductCategories',
          'expiredProducts',
          'outOfStock',
          'lowStock'
        ].includes(metric.id)
      ),
      topProducts: serverSections.top_products === true,
      topProductsAllTime: serverSections.top_products_all_time === true,
      latestSales: serverSections.latest_sales === true && latestSaleColumns.length > 0
    },
    generatedAt: new Date().toISOString()
  };
}
