import type { SalesReportResponse } from './salesReportTypes';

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
  return salesReport;
}
