import type { ExpenseReportResponse } from './expenseReportTypes';
import { posRequest } from '../pos/posClient';
import { number, text } from '../pos/posPayload';
import { reportRows } from './reportPayload';

export async function getExpenseReport(): Promise<ExpenseReportResponse> {
  const payload = await posRequest<unknown>('api/v100/admin/expense-report', {
    query: { q: 'all-time' }
  });
  return {
    items: reportRows(payload).map((item) => ({
      id: number(item.id),
      date: text(item.date).slice(0, 10),
      description: text(item.title),
      category: text(item.category),
      total: number(item.total),
      note: text(item.notes)
    }))
  };
}
