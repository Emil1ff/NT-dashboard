export type OverviewMetricId =
  | 'totalProducts'
  | 'totalSuppliers'
  | 'totalCustomers'
  | 'totalSales'
  | 'totalPurchases'
  | 'totalIncome'
  | 'salesAmount'
  | 'purchaseAmount'
  | 'expenseAmount'
  | 'salesReturns'
  | 'returnAmount'
  | 'pendingReturns'
  | 'totalDebt'
  | 'expiredProducts'
  | 'outOfStock'
  | 'lowStock'
  | 'totalWarehouses'
  | 'totalDiscounts'
  | 'customerCards'
  | 'giftCards'
  | 'activeCustomerCards'
  | 'receivables';

export interface OverviewMetric {
  id: OverviewMetricId;
  value: number;
  format: 'number' | 'currency';
  href?: string;
}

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
  quantity: number;
  purchasePrice: number;
  salePrice: number;
}

export interface OverviewData {
  metrics: OverviewMetric[];
  monthlySales: MonthlySalesPoint[];
  salesByChannel: SalesChannelPoint[];
  topProducts: TopProduct[];
  sections: {
    salesChart: boolean;
    salesChannel: boolean;
    financialMetrics: boolean;
    inventoryAlerts: boolean;
    topProducts: boolean;
  };
  generatedAt: string;
}
