import type {
  PosProductionReport,
  ProfitLossReport,
  ReportSuiteItem,
  ProductionReportItem,
  ProductionReportKind,
  ReportSuiteKind,
  ReportSuiteResponse
} from './reportSuiteTypes';
import { isPosConfigured, posRequest } from '../pos/posClient';
import { number, record, rows, text } from '../pos/posPayload';
import { posCollection } from '../pos/posCollection';

const reports: Record<ReportSuiteKind, ReportSuiteResponse> = {
  purchases: {
    items: [
      {
        id: 3,
        date: '2026-11-11',
        warehouse: 'central',
        searchText: 'PUR-00003 Tech Distribution MMC',
        values: {
          purchaseNumber: 'PUR-00003',
          supplier: 'Tech Distribution MMC',
          orderTotal: 1820,
          receivedTotal: 1765,
          defectiveCost: 55,
          cancelledTotal: 0,
          returnedTotal: 55,
          netCost: 1710,
          productKinds: 4,
          totalQuantity: 12,
          note: '@reportSuite.note.partialReturn'
        }
      },
      {
        id: 2,
        date: '2026-11-07',
        warehouse: 'central',
        searchText: 'PUR-00002 Baku Electronics',
        values: {
          purchaseNumber: 'PUR-00002',
          supplier: 'Baku Electronics',
          orderTotal: 3240,
          receivedTotal: 3240,
          defectiveCost: 0,
          cancelledTotal: 0,
          returnedTotal: 0,
          netCost: 3240,
          productKinds: 6,
          totalQuantity: 20,
          note: '@reportSuite.note.completed'
        }
      },
      {
        id: 1,
        date: '2026-11-02',
        warehouse: 'default',
        searchText: 'PUR-00001 Smart Supply',
        values: {
          purchaseNumber: 'PUR-00001',
          supplier: 'Smart Supply',
          orderTotal: 980,
          receivedTotal: 930,
          defectiveCost: 0,
          cancelledTotal: 50,
          returnedTotal: 0,
          netCost: 930,
          productKinds: 3,
          totalQuantity: 8,
          note: '@reportSuite.note.cancelledItem'
        }
      }
    ]
  },
  defectiveProducts: {
    items: [
      {
        id: 2,
        date: '2026-11-10',
        warehouse: 'central',
        searchText: 'Sony WH-1000XM5 DEMO-TECH-007',
        values: {
          product: 'Sony WH-1000XM5 Black',
          sku: 'DEMO-TECH-007',
          defectiveQuantity: 2,
          returnedDefective: 1,
          remainingDefective: 1,
          defectiveCost: 349,
          remainingDefectiveCost: 174.5
        }
      },
      {
        id: 1,
        date: '2026-11-06',
        warehouse: 'central',
        searchText: 'Xiaomi Redmi Note 13 Pro DEMO-TECH-003',
        values: {
          product: 'Xiaomi Redmi Note 13 Pro 8/256GB',
          sku: 'DEMO-TECH-003',
          defectiveQuantity: 1,
          returnedDefective: 0,
          remainingDefective: 1,
          defectiveCost: 505,
          remainingDefectiveCost: 505
        }
      }
    ]
  },
  payments: {
    items: [
      {
        id: 3,
        date: '2026-11-12',
        warehouse: 'central',
        searchText: 'INV-00004',
        values: { invoiceId: 'INV-00004', paymentType: '@reportSuite.payment.cash', total: 420 }
      },
      {
        id: 2,
        date: '2026-11-11',
        warehouse: 'central',
        searchText: 'INV-00003',
        values: { invoiceId: 'INV-00003', paymentType: '@reportSuite.payment.card', total: 825.99 }
      },
      {
        id: 1,
        date: '2026-11-08',
        warehouse: 'default',
        searchText: 'INV-00002',
        values: { invoiceId: 'INV-00002', paymentType: '@reportSuite.payment.bank', total: 1000 }
      }
    ]
  },
  warehouseStock: {
    items: [
      {
        id: 1,
        warehouse: 'central',
        searchText: 'Samsung 55 QLED Smart TV Q70C DEMO-TECH-010',
        values: {
          product: 'Samsung 55 QLED 4K Smart TV Q70C',
          sku: 'DEMO-TECH-010',
          stockWarning: 5,
          attribute: '55″ / QLED',
          stock: 6
        }
      },
      {
        id: 2,
        warehouse: 'central',
        searchText: 'Logitech MX Master 3S Graphite DEMO-TECH-009',
        values: {
          product: 'Logitech MX Master 3S Graphite',
          sku: 'DEMO-TECH-009',
          stockWarning: 8,
          attribute: 'Graphite',
          stock: 30
        }
      },
      {
        id: 3,
        warehouse: 'central',
        searchText: 'Apple Watch Series 9 GPS 45mm DEMO-TECH-008',
        values: {
          product: 'Apple Watch Series 9 GPS 45mm',
          sku: 'DEMO-TECH-008',
          stockWarning: 6,
          attribute: '45 mm',
          stock: 16
        }
      },
      {
        id: 4,
        warehouse: 'central',
        searchText: 'Sony WH-1000XM5 Black DEMO-TECH-007',
        values: {
          product: 'Sony WH-1000XM5 Black',
          sku: 'DEMO-TECH-007',
          stockWarning: 7,
          attribute: 'Black',
          stock: 20
        }
      },
      {
        id: 5,
        warehouse: 'central',
        searchText: 'ASUS TUF Gaming A15 FA507NV DEMO-TECH-006',
        values: {
          product: 'ASUS TUF Gaming A15 FA507NV',
          sku: 'DEMO-TECH-006',
          stockWarning: 5,
          attribute: '16 GB / 512 GB',
          stock: 7
        }
      }
    ]
  },
  warehouseSalePrice: {
    items: [
      {
        id: 1,
        warehouse: 'default',
        values: { productCount: 0, totalValue: 0 }
      },
      {
        id: 2,
        warehouse: 'central',
        values: { productCount: 157, totalValue: 175348.43 }
      }
    ]
  }
};

const productionReports: Record<ProductionReportKind, ProductionReportItem[]> = {
  productionSummary: [
    {
      id: 2,
      remoteId: 'PRD-SUM-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 48,
      total: 48
    },
    {
      id: 1,
      remoteId: 'PRD-SUM-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 36,
      total: 36
    }
  ],
  productionStock: [
    {
      id: 2,
      remoteId: 'PRD-STK-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 157,
      total: 182698.43
    },
    {
      id: 1,
      remoteId: 'PRD-STK-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 149,
      total: 174210.2
    }
  ],
  productionCost: [
    {
      id: 2,
      remoteId: 'PRD-CST-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 24,
      total: 12840
    },
    {
      id: 1,
      remoteId: 'PRD-CST-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 18,
      total: 9340
    }
  ],
  productionDevices: [
    {
      id: 2,
      remoteId: 'PRD-DEV-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 9,
      total: 9
    },
    {
      id: 1,
      remoteId: 'PRD-DEV-001',
      date: '2026-11-04',
      status: 'processing',
      quantity: 8,
      total: 8
    }
  ],
  productionDefectiveLoss: [
    {
      id: 2,
      remoteId: 'PRD-DFL-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 2,
      total: 410
    },
    {
      id: 1,
      remoteId: 'PRD-DFL-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 1,
      total: 185
    }
  ]
};

export async function getReportSuite(kind: ReportSuiteKind): Promise<ReportSuiteResponse> {
  if (isPosConfigured()) {
    if (kind === 'warehouseSalePrice') {
      const payload = await posRequest<unknown>('/api/v100/admin/warehouse-price-report');
      return { items: rows(payload).map((item) => ({
        id: number(item.id), warehouse: text(item.warehouse),
        values: { productCount: number(item.product_count), totalValue: number(item.total_value) }
      })) };
    }
    if (kind === 'warehouseStock') {
      const payload = await posRequest<unknown>('/api/v100/admin/warehouse-stock-report');
      const items = rows(payload);
      return { items: items.flatMap((product) => rows(product.stocks).map((stock, index) => ({
        id: number(product.id) * 10000 + index,
        warehouse: text(stock.warehouse),
        searchText: `${text(product.product)} ${text(product.sku)}`,
        values: { product: text(product.product), sku: text(product.sku), stockWarning: number(product.alert_quantity), attribute: text(stock.attribute), stock: number(stock.quantity) }
      }))) };
    }
    if (kind === 'defectiveProducts') {
      const payload = await posRequest<unknown>('/api/v100/admin/unusable-products-report');
      return { items: rows(payload).map((item) => ({
        id: number(item.id), searchText: `${text(item.product_name)} ${text(item.sku)}`,
        values: { product: text(item.product_name), sku: text(item.sku),
          defectiveQuantity: number(item.total_damaged_quantity),
          returnedDefective: number(item.total_damaged_return_quantity),
          remainingDefective: number(item.total_outstanding_damaged_quantity),
          defectiveCost: number(item.total_damaged_cost),
          remainingDefectiveCost: number(item.total_outstanding_damaged_cost) }
      })) };
    }
    const route = kind === 'purchases' ? 'purchase-report' : 'payment-report';
    const payload = record(await posRequest<unknown>(`/api/v100/admin/${route}`, { query: { q: 'all-time' } }));
    return { items: rows(payload).map((item, index): ReportSuiteItem => {
      const warehouse = text(item.warehouse);
      if (kind === 'payments') return {
        id: index + 1, date: text(item.date).slice(0, 10), warehouse,
        searchText: text(item.invoice_id),
        values: { invoiceId: text(item.invoice_id), paymentType: text(item.payment_type_label ?? item.payment_type), total: number(item.amount) }
      };
      return {
        id: number(item.id), date: text(item.date).slice(0, 10), warehouse,
        searchText: `${text(item.purchase_number)} ${text(item.supplier)}`,
        values: {
          purchaseNumber: text(item.purchase_number), supplier: text(item.supplier),
          orderTotal: number(item.total), receivedTotal: number(item.received_total),
          defectiveCost: number(item.damaged_total), cancelledTotal: number(item.cancelled_total),
          returnedTotal: number(item.returned_total), netCost: number(item.net_expense_total),
          productKinds: number(item.product_count), totalQuantity: number(item.quantity), note: text(item.notes)
        }
      };
    }) };
  }
  return reports[kind];
}

export async function getProductionReport(kind: ProductionReportKind) {
  if (isPosConfigured()) {
    const type = { productionSummary: 'summary', productionStock: 'stock', productionCost: 'cost', productionDevices: 'devices', productionDefectiveLoss: 'defective_loss' }[kind];
    return (await posCollection(`api/v100/admin/production-dashboard/reports/${type}`)).map((item) => ({
      id: number(item.id), remoteId: text(item.remote_id), date: text(item.date),
      status: text(item.status) === 'completed' ? 'completed' as const : 'processing' as const,
      quantity: number(item.quantity), total: number(item.total)
    }));
  }
  return productionReports[kind];
}

export async function getProfitLossReport(from?: string, to?: string): Promise<ProfitLossReport> {
  if (isPosConfigured()) {
    const query = from && to ? { from_date: from, to_date: to } : { q: 'all-time' };
    const payload = record(await posRequest<unknown>('/api/v100/admin/loss-profit-report', { query }));
    const data = record(payload.data);
    let previous = { sales: 0, services: 0, other: 0, cogs: 0, expenses: 0 };
    if (from && to) {
      const fromDate = new Date(`${from}T00:00:00Z`);
      const toDate = new Date(`${to}T00:00:00Z`);
      const periodDays = Math.round((toDate.getTime() - fromDate.getTime()) / 86400000) + 1;
      const previousTo = new Date(fromDate.getTime() - 86400000).toISOString().slice(0, 10);
      const previousFrom = new Date(fromDate.getTime() - periodDays * 86400000).toISOString().slice(0, 10);
      const previousPayload = record(await posRequest<unknown>('/api/v100/admin/loss-profit-report', { query: { from_date: previousFrom, to_date: previousTo } }));
      const past = record(previousPayload.data);
      previous = { sales: number(past.total_sales_price), services: 0, other: 0, cogs: number(past.cost_of_goods_sold), expenses: number(past.total_expenses) };
    }
    return { current: { sales: number(data.total_sales_price), services: 0, other: 0, cogs: number(data.cost_of_goods_sold), expenses: number(data.total_expenses) }, previous, hasPrevious: Boolean(from && to) };
  }
  return {
    current: { sales: 3265.48, services: 420, other: 85, cogs: 2420 },
    previous: { sales: 2890.2, services: 360, other: 50, cogs: 2195 }
  };
}

export async function getPosProductionReport(): Promise<PosProductionReport> {
  if (isPosConfigured()) {
    const [sales, purchases, expenses, stock, warehousePrices] = await Promise.all([
      posRequest<unknown>('/api/v100/admin/sale-report', { query: { q: 'all-time' } }),
      posRequest<unknown>('/api/v100/admin/purchase-report', { query: { q: 'all-time' } }),
      posRequest<unknown>('/api/v100/admin/expense-report', { query: { q: 'all-time' } }),
      posRequest<unknown>('/api/v100/admin/warehouse-stock-report'),
      posRequest<unknown>('/api/v100/admin/warehouse-price-report')
    ]);
    const sale = record(sales); const purchase = record(purchases); const expense = record(expenses);
    return {
      grossSales: number(sale.gross_total), saleReturns: number(sale.returns_total), paid: number(sale.total_paid), due: number(sale.due_total), payments: number(sale.total_paid),
      orderedPurchases: number(purchase.ordered_total), receivedPurchases: number(purchase.received_total), purchaseCost: number(purchase.net_expense_total),
      expenses: number(expense.total), stockQuantity: rows(stock).reduce((sum, product) => sum + rows(product.stocks).reduce((qty, item) => qty + number(item.quantity), 0), 0),
      stockValue: rows(warehousePrices).reduce((sum, warehouse) => sum + number(warehouse.total_value), 0)
    };
  }
  return {
    grossSales: 3265.48,
    saleReturns: 54.9,
    paid: 2915.98,
    due: 349.5,
    payments: 2915.98,
    orderedPurchases: 6040,
    receivedPurchases: 5935,
    purchaseCost: 5880,
    expenses: 990,
    stockQuantity: 157,
    stockValue: 182698.43
  };
}
