import type {
  PosProductionReport,
  ProductionReportItem,
  ProductionReportKind,
  ProfitLossReport,
  ReportSuiteItem,
  ReportSuiteKind,
  ReportSuiteResponse
} from './reportSuiteTypes';
import { posRequest } from '../pos/posClient';
import { number, record, rows, text } from '../pos/posPayload';
import { reportCollection, reportRecord, reportRows } from './reportPayload';

export async function getReportSuite(kind: ReportSuiteKind): Promise<ReportSuiteResponse> {
  if (kind === 'warehouseSalePrice') {
    const payload = await posRequest<unknown>('api/v100/admin/warehouse-price-report');
    return {
      items: reportRows(payload).map((item) => ({
        id: number(item.id),
        warehouse: text(item.warehouse),
        values: {
          productCount: number(item.product_count),
          totalValue: number(item.total_value)
        }
      }))
    };
  }

  if (kind === 'warehouseStock') {
    const payload = await posRequest<unknown>('api/v100/admin/warehouse-stock-report');
    return {
      items: reportRows(payload).flatMap((product) =>
        rows(product.stocks).map((stock) => ({
          id: number(stock.id ?? product.id),
          warehouse: text(stock.warehouse),
          searchText: `${text(product.product)} ${text(product.sku)}`,
          values: {
            product: text(product.product),
            sku: text(product.sku),
            stockWarning: number(product.alert_quantity),
            attribute: text(stock.attribute),
            stock: number(stock.quantity)
          }
        }))
      )
    };
  }

  if (kind === 'defectiveProducts') {
    const payload = await posRequest<unknown>('api/v100/admin/unusable-products-report');
    return {
      items: reportRows(payload).map((item) => ({
        id: number(item.id),
        searchText: `${text(item.product_name)} ${text(item.sku)}`,
        values: {
          product: text(item.product_name),
          sku: text(item.sku),
          defectiveQuantity: number(item.total_damaged_quantity),
          returnedDefective: number(item.total_damaged_return_quantity),
          remainingDefective: number(item.total_outstanding_damaged_quantity),
          defectiveCost: number(item.total_damaged_cost),
          remainingDefectiveCost: number(item.total_outstanding_damaged_cost)
        }
      }))
    };
  }

  const route = kind === 'purchases' ? 'purchase-report' : 'payment-report';
  const payload = await posRequest<unknown>(`api/v100/admin/${route}`, {
    query: { q: 'all-time' }
  });
  return {
    items: reportRows(payload).map((item): ReportSuiteItem => {
      const warehouse = text(item.warehouse);
      if (kind === 'payments') {
        return {
          id: number(item.id ?? item.invoice_id),
          date: text(item.date).slice(0, 10),
          warehouse,
          searchText: text(item.invoice_id),
          values: {
            invoiceId: text(item.invoice_id),
            paymentType: text(item.payment_type_label ?? item.payment_type),
            total: number(item.amount)
          }
        };
      }
      return {
        id: number(item.id),
        date: text(item.date).slice(0, 10),
        warehouse,
        searchText: `${text(item.purchase_number)} ${text(item.supplier)}`,
        values: {
          purchaseNumber: text(item.purchase_number),
          supplier: text(item.supplier),
          orderTotal: number(item.total),
          receivedTotal: number(item.received_total),
          defectiveCost: number(item.damaged_total),
          cancelledTotal: number(item.cancelled_total),
          returnedTotal: number(item.returned_total),
          netCost: number(item.net_expense_total),
          productKinds: number(item.product_count),
          totalQuantity: number(item.quantity),
          note: text(item.notes)
        }
      };
    })
  };
}

export async function getProductionReport(
  kind: ProductionReportKind
): Promise<ProductionReportItem[]> {
  const type = {
    productionSummary: 'summary',
    productionStock: 'stock',
    productionCost: 'cost',
    productionDevices: 'devices',
    productionDefectiveLoss: 'defective_loss'
  }[kind];
  return (await reportCollection(`api/v100/admin/production-dashboard/reports/${type}`)).map(
    (item) => ({
      id: number(item.id),
      remoteId: text(item.remote_id),
      date: text(item.date),
      status: text(item.status) === 'completed' ? ('completed' as const) : ('processing' as const),
      quantity: number(item.quantity),
      total: number(item.total)
    })
  );
}

export async function getProfitLossReport(from?: string, to?: string): Promise<ProfitLossReport> {
  const query = from && to ? { from_date: from, to_date: to } : { q: 'all-time' };
  const payload = reportRecord(
    await posRequest<unknown>('api/v100/admin/loss-profit-report', { query })
  );
  const data = record(payload.data);
  let previous: ProfitLossReport['previous'];

  if (from && to) {
    const fromDate = new Date(`${from}T00:00:00Z`);
    const toDate = new Date(`${to}T00:00:00Z`);
    const periodDays = Math.round((toDate.getTime() - fromDate.getTime()) / 86400000) + 1;
    const previousTo = new Date(fromDate.getTime() - 86400000).toISOString().slice(0, 10);
    const previousFrom = new Date(fromDate.getTime() - periodDays * 86400000)
      .toISOString()
      .slice(0, 10);
    const previousPayload = reportRecord(
      await posRequest<unknown>('api/v100/admin/loss-profit-report', {
        query: { from_date: previousFrom, to_date: previousTo }
      })
    );
    const past = record(previousPayload.data);
    previous = {
      sales: number(past.total_sales_price),
      cogs: number(past.cost_of_goods_sold),
      expenses: number(past.total_expenses)
    };
  }

  return {
    current: {
      sales: number(data.total_sales_price),
      cogs: number(data.cost_of_goods_sold),
      expenses: number(data.total_expenses)
    },
    previous,
    hasPrevious: Boolean(from && to)
  };
}

export async function getPosProductionReport(): Promise<PosProductionReport> {
  const [sales, purchases, expenses, stock, warehousePrices] = await Promise.all([
    posRequest<unknown>('api/v100/admin/sale-report', { query: { q: 'all-time' } }),
    posRequest<unknown>('api/v100/admin/purchase-report', { query: { q: 'all-time' } }),
    posRequest<unknown>('api/v100/admin/expense-report', { query: { q: 'all-time' } }),
    posRequest<unknown>('api/v100/admin/warehouse-stock-report'),
    posRequest<unknown>('api/v100/admin/warehouse-price-report')
  ]);
  const sale = reportRecord(sales);
  const purchase = reportRecord(purchases);
  const expense = reportRecord(expenses);
  return {
    grossSales: number(sale.gross_total),
    saleReturns: number(sale.returns_total),
    paid: number(sale.total_paid),
    due: number(sale.due_total),
    payments: number(sale.total_paid),
    orderedPurchases: number(purchase.ordered_total),
    receivedPurchases: number(purchase.received_total),
    purchaseCost: number(purchase.net_expense_total),
    expenses: number(expense.total),
    stockQuantity: reportRows(stock).reduce(
      (sum, product) =>
        sum + rows(product.stocks).reduce((qty, item) => qty + number(item.quantity), 0),
      0
    ),
    stockValue: reportRows(warehousePrices).reduce(
      (sum, warehouse) => sum + number(warehouse.total_value),
      0
    )
  };
}
