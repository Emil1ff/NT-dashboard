import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import type {
  CombinedReportQuery,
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
import { reportRecord, reportRows } from './reportPayload';

export async function getReportSuite(
  kind: ReportSuiteKind,
  options: PosPageOptions = {}
): Promise<ReportSuiteResponse> {
  if (kind === 'warehouseSalePrice') {
    const payload = await posRequest<unknown>('api/v100/admin/warehouse-price-report', {
      signal: options.signal,
      query: { ...options.query, page: options.page ?? 1, per_page: options.perPage ?? 10 }
    });
    return {
      total: number(record(payload).total),
      summary: suiteSummary(record(record(payload).summary)),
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
    const payload = await posRequest<unknown>('api/v100/admin/warehouse-stock-report', {
      signal: options.signal,
      query: { ...options.query, page: options.page ?? 1, per_page: options.perPage ?? 10 }
    });
    return {
      total: number(record(payload).total),
      summary: suiteSummary(record(record(payload).summary)),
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
    const payload = await posRequest<unknown>('api/v100/admin/unusable-products-report', {
      signal: options.signal,
      query: { ...options.query, page: options.page ?? 1, per_page: options.perPage ?? 10 }
    });
    return {
      total: number(record(payload).total),
      summary: suiteSummary(record(record(payload).summary)),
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
    signal: options.signal,
    query: {
      q: 'all-time',
      ...options.query,
      page: options.page ?? 1,
      per_page: options.perPage ?? 10
    }
  });
  return {
    total: number(record(record(payload).pagination).total),
    summary: suiteSummary(record(payload)),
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
  kind: ProductionReportKind,
  options: PosPageOptions
): Promise<{ items: ProductionReportItem[]; total: number }> {
  const type = {
    productionSummary: 'summary',
    productionStock: 'stock',
    productionCost: 'cost',
    productionDevices: 'devices',
    productionDefectiveLoss: 'defective_loss'
  }[kind];
  const page = await posPage(`api/v100/admin/production-dashboard/reports/${type}`, options);
  return {
    total: page.total,
    items: page.items.map((item) => ({
      id: number(item.id),
      remoteId: text(item.remote_id),
      date: text(item.date),
      status: text(item.status) === 'completed' ? ('completed' as const) : ('processing' as const),
      quantity: number(item.quantity),
      total: number(item.total)
    }))
  };
}

function suiteSummary(data: Record<string, unknown>): Record<string, number> {
  const fields: Record<string, string> = {
    total: 'total',
    netCost: 'net_expense_total',
    orderTotal: 'ordered_total',
    receivedTotal: 'received_total',
    defectiveCost: 'damaged_total',
    cancelledTotal: 'cancelled_total',
    returnedTotal: 'returned_total',
    productKinds: 'product_count',
    totalQuantity: 'total_quantity',
    defectiveQuantity: 'total_damaged_quantity',
    returnedDefective: 'total_damaged_return_quantity',
    remainingDefective: 'total_outstanding_damaged_quantity',
    remainingDefectiveCost: 'total_outstanding_damaged_cost'
  };
  const summary = Object.fromEntries(
    Object.entries(fields).flatMap(([key, field]) =>
      Object.hasOwn(data, field) ? [[key, number(data[field])]] : []
    )
  );
  if (Object.hasOwn(data, 'total_damaged_cost'))
    summary.defectiveCost = number(data.total_damaged_cost);
  return summary;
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

export function getPosProductionReport(query: CombinedReportQuery, signal?: AbortSignal) {
  return posRequest<PosProductionReport>('api/v100/admin/combined-report', { query, signal });
}
