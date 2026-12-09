export type ExpenseCategory = string;

export interface ExpenseReportRecord {
  id: number;
  date: string;
  description: string;
  category: ExpenseCategory;
  total: number;
  note: string;
}

export interface ExpenseReportResponse {
  total: number;
  summary: number;
  items: ExpenseReportRecord[];
}
