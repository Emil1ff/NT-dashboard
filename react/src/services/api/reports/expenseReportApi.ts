import type { PosPageOptions } from '@services/api/pos/posCollection';
import type { ExpenseReportResponse } from './expenseReportTypes';
import { posRequest } from '../pos/posClient';
import { number, record, text } from '../pos/posPayload';
import { reportRows } from './reportPayload';

export async function getExpenseReport(
  options: PosPageOptions = {}
): Promise<ExpenseReportResponse> {
  const payload = await posRequest<unknown>('api/v100/admin/expense-report', {
    signal: options.signal,
    query: {
      q: 'all-time',
      ...options.query,
      page: options.page ?? 1,
      per_page: options.perPage ?? 10
    }
  });
  const data = record(payload);
  return {
    total: number(record(data.pagination).total),
    summary: number(data.total),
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
