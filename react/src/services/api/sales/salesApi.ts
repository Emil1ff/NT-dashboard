import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { SaleInput, SaleOptions, SaleRecord, SalesResponse } from './salesTypes';
import { isPosConfigured, posRequest, PosApiError } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, number, relationName, text, type PosRecord } from '@services/api/pos/posPayload';

export async function getSaleOptions(): Promise<SaleOptions> {
  if (!isPosConfigured()) return { products: [], customers: [], warehouses: [] };
  const [stocks, customers, warehouses] = await Promise.all([
    posCollection('api/v100/admin/product-stocks'),
    posCollection('api/v100/admin/customers'),
    posCollection('api/v100/admin/warehouses')
  ]);
  return {
    products: stocks
      .filter((item) => number(item.quantity) > 0)
      .map((item) => ({
        id: id(item.product_stock_id ?? item.id),
        productId: id(item.product_id),
        infoId: id(item.product_info_id),
        warehouseId: id(item.warehouse_id),
        name: text(item.product_name) || relationName(item.product),
        code: text(item.sku ?? item.barcode),
        stock: number(item.quantity),
        price: number(item.stock_customer_buying_price ?? item.customer_buying_price)
      }))
      .filter((item) => item.id > 0 && item.infoId > 0 && item.productId > 0),
    customers: customers.map((item) => ({
      id: id(item.id),
      name: `${text(item.first_name)} ${text(item.last_name)}`.trim()
    })),
    warehouses: warehouses.map((item) => ({ id: id(item.id), name: text(item.name) }))
  };
}

const storageKey = 'nt-dashboard-sales';
const demoRecords: SaleRecord[] = [
  {
    id: 3,
    invoiceNumber: 'INV-00003',
    warehouse: 'Mərkəzi anbar',
    date: '2026-11-12',
    customerName: 'Aylin Məmmədova',
    total: 825.99,
    paid: 825.99,
    debt: 0,
    paymentType: 'cash',
    status: 'completed',
    deliveryStatus: 'delivered'
  },
  {
    id: 2,
    invoiceNumber: 'INV-00002',
    warehouse: 'Mərkəzi anbar',
    date: '2026-11-11',
    customerName: 'Murad Əliyev',
    total: 1349.5,
    paid: 1000,
    debt: 349.5,
    paymentType: 'card',
    status: 'completed',
    deliveryStatus: 'pending'
  },
  {
    id: 1,
    invoiceNumber: 'INV-00001',
    warehouse: 'Nərimanov mağazası',
    date: '2026-11-10',
    customerName: 'Pərakəndə müştəri',
    total: 669.99,
    paid: 669.99,
    debt: 0,
    paymentType: 'bank',
    status: 'completed',
    deliveryStatus: 'delivered'
  }
];

let memoryRecords = demoRecords;

function readRecords(): SaleRecord[] {
  const records = readLocalRecords(storageKey, memoryRecords);
  memoryRecords = records;
  return records;
}

function response(items: SaleRecord[]): SalesResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getSales(): Promise<SalesResponse> {
  if (isPosConfigured()) {
    const invoices = await posCollection('api/v100/admin/invoice-list');
    const warehouses = await posCollection('api/v100/admin/warehouses').catch((error: unknown) => {
      if (error instanceof PosApiError && error.statusCode === 403) return [];
      throw error;
    });
    const names = new Map(warehouses.map((item) => [id(item.id), text(item.name)]));
    const items: SaleRecord[] = invoices.map((item) => ({
      id: id(item.id),
      invoiceNumber: text(item.invoice_number),
      warehouse: names.get(id(item.warehouse_id)) ?? text(item.warehouse_id),
      date: text(item.date),
      customerName: text(item.customer_name),
      total: number(item.total),
      paid: number(item.total_paid),
      debt: number(item.due),
      paymentType:
        item.payment_type === 'bank' ? 'bank' : item.payment_type === 'cash' ? 'cash' : 'card',
      status: item.status === 'pending' ? 'draft' : 'completed',
      deliveryStatus: item.delivery_status === 'delivered' ? 'delivered' : 'pending'
    }));
    return { success: true, items, total: items.length };
  }
  return response(readRecords());
}

export function getSaleDetail(invoiceId: number): Promise<PosRecord> {
  if (!isPosConfigured()) {
    const item = readRecords().find((sale) => sale.id === invoiceId);
    return Promise.resolve((item ?? {}) as unknown as PosRecord);
  }
  return posRequest<PosRecord>(`api/v100/admin/invoice-details/${invoiceId}`);
}

export async function createSale(values: SaleInput): Promise<SalesResponse> {
  if (isPosConfigured()) {
    if (
      !values.customerId ||
      !values.warehouseId ||
      !values.productStockId ||
      !values.productInfoId ||
      !values.productId ||
      !values.quantity ||
      !values.unitPrice
    ) {
      throw new Error('Select a POS customer, warehouse and stocked product');
    }
    await posRequest('api/v100/admin/invoice-create', {
      method: 'POST',
      body: JSON.stringify({
        submission_key: crypto.randomUUID(),
        date: values.date,
        warehouse_id: values.warehouseId,
        customer_id: values.customerId,
        payment_type: values.paymentType === 'card' ? 'online' : values.paymentType,
        total_paid: values.paid,
        credit_sale: values.paid < values.total,
        discount: values.discountPercent ?? 0,
        discount_type: 'percent',
        notes: values.notes ?? '',
        status: values.status === 'draft' ? 'pending' : undefined,
        is_delivered: values.deliveryStatus === 'delivered',
        items: [
          {
            product_stock_id: values.productStockId,
            product_info_id: values.productInfoId,
            product_id: values.productId,
            name: values.productName ?? '',
            quantity: values.quantity,
            price: values.unitPrice
          }
        ]
      })
    });
    return getSales();
  }
  const records = readRecords();
  const id = records.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  const record: SaleRecord = {
    id,
    invoiceNumber: `INV-${String(id).padStart(5, '0')}`,
    ...values,
    debt: Math.max(0, values.total - values.paid)
  };
  const nextRecords = [record, ...records];
  memoryRecords = nextRecords;
  saveLocalRecords(storageKey, nextRecords);
  return response(nextRecords);
}
