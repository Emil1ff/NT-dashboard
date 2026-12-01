import type { ExpenseReportResponse } from './expenseReportTypes';
import { isPosConfigured, posRequest } from '../pos/posClient';
import { number, record, rows, text } from '../pos/posPayload';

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
  if (isPosConfigured()) {
    const payload = record(await posRequest<unknown>('/api/v100/admin/expense-report', { query: { q: 'all-time' } }));
    return { items: rows(payload).map((item) => ({
      id: number(item.id),
      date: text(item.date).slice(0, 10),
      description: text(item.title),
      category: text(item.category),
      total: number(item.total),
      note: text(item.notes)
    })) };
  }
  return expenseReport;
}
