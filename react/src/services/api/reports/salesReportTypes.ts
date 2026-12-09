export type SalesReportWarehouse = string;

export interface SalesReportRecord {
  id: number;
  invoiceId: string;
  date: string;
  warehouse: SalesReportWarehouse;
  customer: string;
  tax: number;
  discount: number;
  total: number;
  returned: number;
  paid: number;
  debt: number;
}

export interface SalesReportResponse {
  total: number;
  summary: { total: number; returned: number; paid: number; debt: number };
  items: SalesReportRecord[];
}
