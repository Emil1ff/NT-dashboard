import type {
  HeldSale,
  HeldSaleDraft,
  SaleAddress,
  SaleCreateResult,
  SaleInput,
  SaleOptions,
  SaleRecord,
  SalesResponse
} from './salesTypes';
import { getPosBranch, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import {
  id,
  number,
  record,
  relationName,
  rows,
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

function saleAddress(value: unknown): SaleAddress {
  const item = record(value);
  return {
    name: text(item.name),
    email: text(item.email),
    phone: text(item.phone ?? item.phone_number),
    addressLine1: text(item.address_line_1),
    addressLine2: text(item.address_line_2),
    city: text(item.city),
    state: text(item.state),
    zip: text(item.zip),
    country: text(item.country)
  };
}

function addressBody(value: SaleAddress & { printOnReceipt?: boolean }) {
  return {
    name: value.name,
    email: value.email,
    phone: value.phone,
    address_line_1: value.addressLine1,
    address_line_2: value.addressLine2,
    city: value.city,
    state: value.state,
    zip: value.zip,
    country: value.country,
    ...(value.printOnReceipt !== undefined ? { print_on_receipt: value.printOnReceipt } : {})
  };
}

function flag(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

function stockWarehouseId(item: PosRecord): number {
  return id(item.warehouse_id ?? record(item.warehouse).id);
}

export async function getSaleCatalog(canListWarehouses: boolean) {
  const stocks = (await posCollection('api/v100/admin/product-stocks')).filter(
    (item) => number(item.quantity ?? item.stock) > 0
  );
  const needsWarehouse = !stocks.length || stocks.some((item) => !stockWarehouseId(item));
  const warehouses =
    canListWarehouses && needsWarehouse ? await posCollection('api/v100/admin/warehouses') : [];
  const warehouseIds = new Map(
    warehouses.map((warehouse) => [text(warehouse.name).trim().toLowerCase(), id(warehouse.id)])
  );
  const products: SaleOptions['products'] = stocks
    .map((item) => {
      const product = record(item.product);
      const productInfo = record(item.product_info);
      return {
        id: id(item.product_stock_id ?? item.id),
        productId: id(item.product_id ?? product.id),
        infoId: id(item.product_info_id ?? productInfo.id) || undefined,
        warehouseId:
          stockWarehouseId(item) ||
          warehouseIds.get(relationName(item.warehouse).trim().toLowerCase()) ||
          0,
        name: text(item.product_name) || relationName(item.product),
        code: text(item.sku ?? productInfo.sku ?? product.sku ?? item.barcode ?? product.barcode),
        barcode: text(item.barcode ?? productInfo.barcode ?? product.barcode),
        stock: number(item.quantity ?? item.stock),
        price: number(
          item.price_for_sale ??
            item.stock_customer_buying_price ??
            item.customer_buying_price ??
            item.price
        ),
        imageUrl: text(item.display_image_url ?? item.image_url ?? product.thumb_url) || undefined,
        categoryId: id(item.category_id ?? product.category_id) || undefined
      };
    })
    .filter((item) => item.id > 0 && item.productId > 0 && item.warehouseId > 0);
  const stockedWarehouseId = products.reduce(
    (lowest, product) => Math.min(lowest, product.warehouseId),
    Infinity
  );
  return {
    products,
    warehouseId: Number.isFinite(stockedWarehouseId) ? stockedWarehouseId : id(warehouses[0]?.id)
  };
}

export async function getSaleCustomers(): Promise<SaleOptions['customers']> {
  return (await posCollection('api/v100/admin/dropdown-customers'))
    .map((item) => ({
      id: id(item.id),
      name:
        text(item.full_name).trim() ||
        `${text(item.first_name)} ${text(item.last_name)}`.trim() ||
        `#${id(item.id)}`
    }))
    .filter((item) => item.id > 0);
}

export async function getSaleCategoryOptions(needProductMetadata: boolean) {
  const [categoryRows, productRows] = await Promise.all([
    posCollection('api/v100/admin/categories'),
    needProductMetadata ? posCollection('api/v100/admin/product-list') : Promise.resolve([])
  ]);
  return {
    categories: categoryRows
      .map((item) => ({ id: id(item.id), name: text(item.name) }))
      .filter((item) => item.id > 0 && item.name),
    products: new Map(
      productRows.map((product) => [
        id(product.id),
        {
          categoryId: id(product.category_id) || undefined,
          imageUrl: text(product.thumb_url ?? product.image) || undefined
        }
      ])
    )
  };
}

export async function getSales(): Promise<SalesResponse> {
  const invoices = await posCollection('api/v100/admin/invoice-list');
  const items: SaleRecord[] = invoices.map((item) => ({
    id: id(item.id),
    invoiceNumber: text(item.invoice_number),
    warehouse: relationName(item.warehouse) || text(item.warehouse_name),
    warehouseId: id(item.warehouse_id),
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

export async function getSalesWarehouseNames(): Promise<Map<number, string>> {
  const warehouses = await posCollection('api/v100/admin/warehouses');
  return new Map(warehouses.map((item) => [id(item.id), text(item.name)]));
}

export function getSaleDetail(invoiceId: number): Promise<PosRecord> {
  return posRequest<PosRecord>(`api/v100/admin/invoice-details/${invoiceId}`);
}

export async function createSale(
  values: SaleInput,
  submissionKey: string
): Promise<SaleCreateResult> {
  if (!values.customerId || !values.warehouseId || values.items.length === 0) {
    throw new Error('Select a POS customer, warehouse and stocked product');
  }
  const response = await posRequest<unknown>('api/v100/admin/invoice-create', {
    method: 'POST',
    body: JSON.stringify({
      submission_key: submissionKey,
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
      ...(values.billing ? { billing: addressBody(values.billing) } : {}),
      ...(values.shipping ? { shipping: addressBody(values.shipping) } : {}),
      status: values.status === 'draft' ? 'pending' : undefined,
      ...(values.deliveryStatus === 'delivered' ? { is_delivered: true } : {}),
      items: values.items.map((item) => ({
        product_stock_id: item.productStockId,
        // The invoice API resolves an omitted identity from the authorized stock row.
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

export function getSaleStoreId(): number {
  return id(getPosBranch());
}

function heldSale(value: unknown, includeDraft = false): HeldSale {
  const cart = record(value);
  const snapshot = record(cart.snapshot);
  const form = record(snapshot.form);
  const items = rows(form.items).map((item) => ({
    productStockId: id(item.product_stock_id ?? item.id),
    productInfoId: id(item.product_info_id) || undefined,
    productId: id(item.product_id),
    productName: text(item.name),
    code: text(item.sku),
    quantity: number(item.quantity),
    unitPrice: number(item.price),
    discountPercent: text(item.discount_type) === 'percent' ? number(item.discount) : 0,
    stock: number(item.stock ?? item.stock_quantity)
  }));
  const total = number(
    snapshot.total,
    items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity * (1 - item.discountPercent / 100),
      0
    )
  );
  const paymentType = salePaymentType(form.payment_type) ?? 'cash';
  const draft: HeldSaleDraft = {
    customerId: id(form.customer_id),
    warehouseId: id(form.warehouse_id),
    items,
    date: text(form.date),
    dueDate: text(form.due_date),
    discountPercent: text(form.discount_type) === 'percent' ? number(form.discount) : 0,
    paid: number(form.total_paid),
    paymentType,
    creditSale: flag(form.credit_sale),
    delivery: flag(form.is_delivered),
    notes: text(form.notes),
    billing: saleAddress(form.billing),
    shipping: {
      ...saleAddress(form.shipping),
      printOnReceipt: flag(record(form.shipping).print_on_receipt)
    }
  };
  return {
    id: text(cart.id),
    version: number(cart.version),
    createdAt: text(cart.created_at),
    expiresAt: text(cart.expires_at) || null,
    durationMinutes: number(cart.duration_minutes),
    customerName: text(snapshot.customer_name),
    itemCount: items.length,
    total,
    canRestore: flag(cart.snapshot_can_resume ?? cart.snapshot_can_restore),
    ...(includeDraft ? { draft } : {})
  };
}

export async function getHeldSales(storeId: number, warehouseId: number): Promise<HeldSale[]> {
  if (!storeId || !warehouseId) return [];
  const payload = record(
    await posRequest<unknown>('api/v100/admin/pos-carts', {
      query: { store_id: storeId, warehouse_id: warehouseId, sale_mode: 'normal' }
    })
  );
  return rows(payload.carts).map((cart) => heldSale(cart));
}

export async function holdSale(
  storeId: number,
  draft: HeldSaleDraft,
  customerName: string,
  total: number,
  durationMinutes?: number
): Promise<HeldSale> {
  const form = {
    date: draft.date,
    due_date: draft.dueDate,
    customer_id: draft.customerId,
    warehouse_id: draft.warehouseId,
    billing: addressBody(draft.billing),
    shipping: addressBody(draft.shipping),
    notes: draft.notes,
    items: draft.items.map((item) => ({
      id: item.productStockId,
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
    })),
    payment_type: draft.paymentType === 'card' ? 'online' : draft.paymentType,
    total_paid: draft.paid,
    credit_sale: draft.creditSale,
    is_delivered: draft.delivery,
    discount: draft.discountPercent,
    discount_type: 'percent'
  };
  const payload = await posRequest<unknown>('api/v100/admin/pos-carts', {
    method: 'POST',
    body: JSON.stringify({
      id: crypto.randomUUID(),
      version: 0,
      hold: true,
      store_id: storeId,
      warehouse_id: draft.warehouseId,
      sale_mode: 'normal',
      ...(durationMinutes ? { duration_minutes: durationMinutes } : {}),
      items: draft.items.map((item) => ({
        product_stock_id: item.productStockId,
        quantity: item.quantity
      })),
      snapshot: {
        form,
        customer_name: customerName,
        total,
        shipping_same_billing: false,
        client_write_id: crypto.randomUUID()
      }
    })
  });
  return heldSale(payload);
}

export async function restoreHeldSale(cart: HeldSale): Promise<HeldSaleDraft> {
  const resumed = await posRequest<unknown>(`api/v100/admin/pos-carts/${cart.id}/resume`, {
    method: 'POST',
    body: JSON.stringify({ version: cart.version })
  });
  const restored = heldSale(resumed, true);
  if (!restored.canRestore || !restored.draft) {
    throw new Error('Bu satışı davam etdirmək üçün lazımi sahə icazələri yoxdur');
  }
  await deleteHeldSale(restored);
  return restored.draft;
}

export async function deleteHeldSale(cart: Pick<HeldSale, 'id' | 'version'>): Promise<void> {
  await posRequest(`api/v100/admin/pos-carts/${cart.id}`, {
    method: 'DELETE',
    body: JSON.stringify({ version: cart.version })
  });
}
