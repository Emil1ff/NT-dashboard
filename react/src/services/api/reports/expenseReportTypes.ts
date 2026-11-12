export type ExpenseCategory = 'office' | 'utilities' | 'logistics' | 'marketing' | 'maintenance';

export interface ExpenseReportRecord {
  id: number;
  date: string;
  description: 'officeSupplies' | 'electricity' | 'delivery' | 'advertising' | 'equipment';
  category: ExpenseCategory;
  total: number;
  note: 'monthly' | 'invoice' | 'campaign' | 'service';
}

export interface ExpenseReportResponse {
  items: ExpenseReportRecord[];
}
