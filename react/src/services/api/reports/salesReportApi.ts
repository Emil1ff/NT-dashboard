import type { SalesReportResponse } from './salesReportTypes';
import { posRequest } from '../pos/posClient';
import { number, text } from '../pos/posPayload';
import { reportRows } from './reportPayload';

export async function getSalesReport(): Promise<SalesReportResponse> {
  const payload = await posRequest<unknown>('api/v100/admin/sale-report', {
    query: { q: 'all-time' }
  });
  return {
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
