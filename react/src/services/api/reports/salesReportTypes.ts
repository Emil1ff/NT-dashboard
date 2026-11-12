export type SalesReportWarehouse = 'central' | 'branch28May';

export interface SalesReportRecord {
  id: number;
  invoiceId: string;
  date: string;
  warehouse: SalesReportWarehouse;
  customer: string;
  purchasePrice: number;
  tax: number;
  discount: number;
  total: number;
  returned: number;
  paid: number;
  debt: number;
}

export interface SalesReportResponse {
  items: SalesReportRecord[];
}
