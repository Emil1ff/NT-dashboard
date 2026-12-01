export type ReportSuiteKind =
  | 'purchases'
  | 'defectiveProducts'
  | 'payments'
  | 'warehouseStock'
  | 'warehouseSalePrice';

export type ProductionReportKind =
  | 'productionSummary'
  | 'productionStock'
  | 'productionCost'
  | 'productionDevices'
  | 'productionDefectiveLoss';

export interface ReportSuiteItem {
  id: number;
  date?: string;
  warehouse?: string;
  searchText?: string;
  values: Record<string, string | number>;
}

export interface ReportSuiteResponse {
  items: ReportSuiteItem[];
}

export interface ProductionReportItem {
  id: number;
  remoteId: string;
  date: string;
  status: 'completed' | 'processing';
  quantity: number;
  total: number;
}

export interface ProfitLossReport {
  current: { sales: number; services: number; other: number; cogs: number; expenses?: number };
  previous: { sales: number; services: number; other: number; cogs: number; expenses?: number };
  hasPrevious?: boolean;
}

export interface PosProductionReport {
  grossSales: number;
  saleReturns: number;
  paid: number;
  due: number;
  payments: number;
  orderedPurchases: number;
  receivedPurchases: number;
  purchaseCost: number;
  expenses: number;
  stockQuantity: number;
  stockValue: number;
}
