import type { SalesReportResponse } from './salesReportTypes';
import { isPosConfigured, posRequest } from '../pos/posClient';
import { number, record, rows, text } from '../pos/posPayload';

const salesReport: SalesReportResponse = {
  items: [
    {
      id: 4,
      invoiceId: 'INV-00004',
      date: '2026-11-12',
      warehouse: 'central',
      customer: 'Nərgiz Məmmədova',
      purchasePrice: 315,
      tax: 64.07,
      discount: 0,
      total: 420,
      returned: 0,
      paid: 420,
      debt: 0
    },
    {
      id: 3,
      invoiceId: 'INV-00003',
      date: '2026-11-11',
      warehouse: 'branch28May',
      customer: 'Elvin Əliyev',
      purchasePrice: 620,
      tax: 126,
      discount: 0,
      total: 825.99,
      returned: 54.9,
      paid: 825.99,
      debt: 0
    },
    {
      id: 2,
      invoiceId: 'INV-00002',
      date: '2026-11-08',
      warehouse: 'central',
      customer: 'Aysel Hüseynova',
      purchasePrice: 980,
      tax: 205.86,
      discount: 25,
      total: 1349.5,
      returned: 0,
      paid: 1000,
      debt: 349.5
    },
    {
      id: 1,
      invoiceId: 'INV-00001',
      date: '2026-11-03',
      warehouse: 'central',
      customer: 'Pərakəndə müştəri',
      purchasePrice: 505,
      tax: 102.2,
      discount: 0,
      total: 669.99,
      returned: 0,
      paid: 669.99,
      debt: 0
    }
  ]
};

export async function getSalesReport(): Promise<SalesReportResponse> {
  if (isPosConfigured()) {
    const payload = record(await posRequest<unknown>('/api/v100/admin/sale-report', { query: { q: 'all-time' } }));
    return { items: rows(payload).map((item) => ({
      id: number(item.id),
      invoiceId: text(item.invoice_id, text(item.id)),
      date: text(item.date).slice(0, 10),
      warehouse: text(item.warehouse),
      customer: text(item.customer),
      purchasePrice: 0,
      tax: number(item.tax),
      discount: number(item.discount),
      total: number(item.total) + number(item.returned),
      returned: number(item.returned),
      paid: number(item.total_paid),
      debt: number(item.due)
    })) };
  }
  return salesReport;
}
