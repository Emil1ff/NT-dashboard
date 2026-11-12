import type { ExpenseReportResponse } from './expenseReportTypes';

const expenseReport: ExpenseReportResponse = {
  items: [
    {
      id: 5,
      date: '2026-11-11',
      description: 'equipment',
      category: 'maintenance',
      total: 185,
      note: 'service'
    },
    {
      id: 4,
      date: '2026-11-08',
      description: 'advertising',
      category: 'marketing',
      total: 320,
      note: 'campaign'
    },
    {
      id: 3,
      date: '2026-11-05',
      description: 'delivery',
      category: 'logistics',
      total: 96.5,
      note: 'invoice'
    },
    {
      id: 2,
      date: '2026-11-03',
      description: 'electricity',
      category: 'utilities',
      total: 248.7,
      note: 'monthly'
    },
    {
      id: 1,
      date: '2026-11-01',
      description: 'officeSupplies',
      category: 'office',
      total: 139.8,
      note: 'invoice'
    }
  ]
};

export async function getExpenseReport(): Promise<ExpenseReportResponse> {
  return expenseReport;
}
