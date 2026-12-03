import type {
  SaleCreateResult,
  SaleInput,
  SaleOptions,
  SaleRecord,
  SalesResponse
} from './salesTypes';
import { posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import {
  id,
  number,
  record,
  relationName,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

function salePaymentType(value: unknown): SaleRecord['paymentType'] {
  const normalized = text(value).trim().toLocaleLowerCase();
  if (normalized === 'cash' || normalized === 'nağd') return 'cash';
  if (normalized === 'bank' || normalized === 'bank köçürməsi') return 'bank';
  if (normalized === 'card' || normalized === 'online' || normalized === 'kart') return 'card';
  return undefined;
}

export async function getSaleOptions(): Promise<SaleOptions> {
  const [stocks, customers, warehouses] = await Promise.all([
    posCollection('api/v100/admin/product-stocks'),
    posCollection('api/v100/admin/dropdown-customers'),
    posCollection('api/v100/admin/warehouses')
  ]);
  const warehouseIds = new Map(
    warehouses.flatMap((warehouse) => {
      const warehouseId = id(warehouse.id);
      const name = text(warehouse.name).trim().toLocaleLowerCase();
      return warehouseId > 0 && name ? [[name, warehouseId] as const] : [];
    })
  );
  return {
    products: stocks
      .filter((item) => number(item.quantity ?? item.stock) > 0)
      .map((item) => {
        const product = record(item.product);
        const productInfo = record(item.product_info);
        const warehouse = record(item.warehouse);
        const warehouseName = relationName(item.warehouse).trim();
        const infoId = id(item.product_info_id ?? productInfo.id);
        return {
          id: id(item.product_stock_id ?? item.id),
          productId: id(item.product_id ?? product.id),
          ...(infoId > 0 ? { infoId } : {}),
          warehouseId:
            id(item.warehouse_id ?? warehouse.id) ||
            warehouseIds.get(warehouseName.toLocaleLowerCase()) ||
            0,
          name: text(item.product_name) || relationName(item.product),
          code: text(item.sku ?? item.barcode ?? product.sku ?? product.barcode),
          stock: number(item.quantity ?? item.stock),
          price: number(
            item.price_for_sale ??
              item.stock_customer_buying_price ??
              item.customer_buying_price ??
              item.price
          )
        };
      })
      .filter((item) => item.id > 0 && item.productId > 0 && item.infoId && item.warehouseId > 0),
    customers: customers
      .map((item) => ({
        id: id(item.id),
        name:
          text(item.full_name).trim() ||
          `${text(item.first_name)} ${text(item.last_name)}`.trim() ||
          `#${id(item.id)}`
      }))
      .filter((item) => item.id > 0),
    warehouses: warehouses.map((item) => ({ id: id(item.id), name: text(item.name) }))
  };
}

export async function getSales(): Promise<SalesResponse> {
  const invoices = await posCollection('api/v100/admin/invoice-list');
  const warehouses = await posCollection('api/v100/admin/warehouses');
  const names = new Map(warehouses.map((item) => [id(item.id), text(item.name)]));
  const items: SaleRecord[] = invoices.map((item) => ({
    id: id(item.id),
    invoiceNumber: text(item.invoice_number),
    warehouse:
      relationName(item.warehouse) ||
      text(item.warehouse_name) ||
      names.get(id(item.warehouse_id)) ||
      '—',
    date: text(item.date),
    customerName: text(item.customer_name),
    total: number(item.total),
    paid: number(item.total_paid),
    debt: number(item.due),
    paymentType: salePaymentType(item.payment_type),
    status: item.status === 'pending' ? 'draft' : 'completed',
    deliveryStatus: item.delivery_status === 'delivered' ? 'delivered' : 'pending'
  }));
  return { success: true, items, total: items.length };
}

export function getSaleDetail(invoiceId: number): Promise<PosRecord> {
  return posRequest<PosRecord>(`api/v100/admin/invoice-details/${invoiceId}`);
}

export async function createSale(values: SaleInput): Promise<SaleCreateResult> {
  if (!values.customerId || !values.warehouseId || values.items.length === 0) {
    throw new Error('Select a POS customer, warehouse and stocked product');
  }
  const response = await posRequest<unknown>('api/v100/admin/invoice-create', {
    method: 'POST',
    body: JSON.stringify({
      submission_key: crypto.randomUUID(),
      date: values.date,
      ...(values.dueDate ? { due_date: values.dueDate } : {}),
      warehouse_id: values.warehouseId,
      customer_id: values.customerId,
      payment_type: values.paymentType === 'card' ? 'online' : values.paymentType,
      total_paid: values.paid,
      ...(values.paid < values.total ? { credit_sale: true } : {}),
      ...(values.discountPercent > 0
        ? { discount: values.discountPercent, discount_type: 'percent' }
        : {}),
      ...(values.notes ? { notes: values.notes } : {}),
      status: values.status === 'draft' ? 'pending' : undefined,
      ...(values.deliveryStatus === 'delivered' ? { is_delivered: true } : {}),
      items: values.items.map((item) => ({
        product_stock_id: item.productStockId,
        product_info_id: item.productInfoId,
        product_id: item.productId,
        name: item.productName,
        sku: item.code,
        quantity: item.quantity,
        price: item.unitPrice,
        ...(item.discountPercent > 0
          ? { discount: item.discountPercent, discount_type: 'percent' }
          : {})
      }))
    })
  });
  const payload = record(response);
  const data = record(payload.data);
  const invoiceId = id(data.id ?? payload.id);
  if (invoiceId <= 0) throw new Error(text(payload.message) || 'Invoice could not be created');
  return { id: invoiceId };
}
