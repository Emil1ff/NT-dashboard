import type { PosPageOptions } from '@services/api/pos/posCollection';
import type { SalesReportResponse } from './salesReportTypes';
import { posRequest } from '../pos/posClient';
import { number, record, text } from '../pos/posPayload';
import { reportRows } from './reportPayload';

export async function getSalesReport(options: PosPageOptions = {}): Promise<SalesReportResponse> {
  const payload = await posRequest<unknown>('api/v100/admin/sale-report', {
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
    summary: {
      total: number(data.gross_total),
      returned: number(data.returns_total),
      paid: number(data.total_paid),
      debt: number(data.due_total)
    },
    items: reportRows(payload).map((item) => ({
      id: number(item.id),
      invoiceId: text(item.invoice_id, text(item.id)),
      date: text(item.date).slice(0, 10),
      warehouse: text(item.warehouse),
      customer: text(item.customer),
      tax: number(item.tax),
      discount: number(item.discount),
      total: number(item.total) + number(item.returned),
      returned: number(item.returned),
      paid: number(item.total_paid),
      debt: number(item.due)
    }))
  };
}
