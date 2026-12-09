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
  total: number;
  summary: Record<string, number>;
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

export interface ProfitLossPeriod {
  sales: number;
  cogs: number;
  expenses: number;
}

export interface ProfitLossReport {
  current: ProfitLossPeriod;
  previous?: ProfitLossPeriod;
  hasPrevious: boolean;
}

export type CombinedReportFilter = 'from_date' | 'to_date' | 'warehouse' | 'remote_id';
export type CombinedReportQuery = Partial<Record<CombinedReportFilter, string>> & {
  q?: 'all-time';
};

export interface PosProductionReport {
  filters: CombinedReportFilter[];
  all_time: boolean;
  range: string | null;
  warehouses: Array<{ id: number; name: string }>;
  pos: Array<{
    key: string;
    label: string;
    metrics: Array<{ label: string; value: number | string | null }>;
  }>;
  production: Array<{
    type: string;
    label: string;
    title?: string | null;
    period_label?: string | null;
    status?: string | null;
    snapshot_at?: string | null;
    totals?: Array<{ label: string; value: string }>;
    rows_count?: number | null;
  }>;
}
