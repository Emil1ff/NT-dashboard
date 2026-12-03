export type OverviewMetricId =
  | 'totalProducts'
  | 'totalSuppliers'
  | 'totalCustomers'
  | 'totalSales'
  | 'totalPurchases'
  | 'totalExpenses'
  | 'totalIncome'
  | 'salesAmount'
  | 'purchaseAmount'
  | 'expenseAmount'
  | 'salesReturns'
  | 'returnRequests'
  | 'returnAmount'
  | 'pendingReturns'
  | 'totalDebt'
  | 'expiredProducts'
  | 'outOfStock'
  | 'lowStock'
  | 'totalStock'
  | 'totalProductCategories'
  | 'ownInvoices'
  | 'ownSalesAmount'
  | 'totalWarehouses'
  | 'totalDiscounts'
  | 'customerCards'
  | 'giftCards'
  | 'activeCustomerCards'
  | 'activeGiftCards'
  | 'totalPayables'
  | 'receivables';

export interface OverviewMetric {
  id: OverviewMetricId;
  value: number;
  format: 'number' | 'currency';
  href?: string;
}

export type OverviewPeriodMode = 'today' | 'month' | 'custom' | 'all';

export interface OverviewPeriodFilter {
  mode: OverviewPeriodMode;
  fromDate?: string;
  toDate?: string;
}

export type OverviewCardDestination = 'top' | 'panel' | 'other';

export type OverviewCardLayout = Partial<Record<OverviewMetricId, OverviewCardDestination>>;

export interface MonthlySalesPoint {
  month: number;
  sales: number;
  purchases: number;
}

export interface SalesChannelPoint {
  channel: 'cash' | 'card' | 'credit';
  value: number;
}

export interface TopProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  salesAmount: number;
}

export type LatestSaleColumn =
  | 'rowNumber'
  | 'invoiceId'
  | 'date'
  | 'customer'
  | 'total'
  | 'paid'
  | 'paymentType'
  | 'status';

export interface LatestSale {
  rowNumber?: number;
  invoiceId?: number;
  date?: string;
  customer?: string;
  total?: number;
  paid?: number;
  paymentType?: string;
  status?: string;
}

export interface OverviewData {
  metrics: OverviewMetric[];
  monthlySales: MonthlySalesPoint[];
  allTimeMonthlySales: MonthlySalesPoint[];
  salesByChannel: SalesChannelPoint[];
  topProducts: TopProduct[];
  topProductsAllTime: TopProduct[];
  latestSales: LatestSale[];
  latestSaleColumns: LatestSaleColumn[];
  sections: {
    salesChart: boolean;
    allTimeSalesChart: boolean;
    salesChannel: boolean;
    financialMetrics: boolean;
    inventoryAlerts: boolean;
    topProducts: boolean;
    topProductsAllTime: boolean;
    latestSales: boolean;
  };
  generatedAt: string;
}
