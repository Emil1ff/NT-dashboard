import type {
  PurchaseInput,
  PurchaseOptions,
  PurchasePageKind,
  PurchaseRecord,
  PurchaseResponse
} from './purchaseTypes';
import { posRawRequest, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { getLocationOptions } from '@services/api/pos/posLocations';
import { id, number, relationName, text, type PosRecord } from '@services/api/pos/posPayload';

const purchasePaths: Record<PurchasePageKind, string> = {
  list: 'purchases',
  orders: 'purchases',
  receipts: 'purchases/receive/list',
  returns: 'purchases/return/list'
};

function optionalNumber(value: unknown): number | undefined {
  return value === null || value === undefined || value === '' ? undefined : number(value);
}

function isReceived(value: unknown): boolean {
  const normalized = text(value).trim().toLocaleLowerCase();
  return (
    value === true ||
    value === 1 ||
    value === '1' ||
    normalized === 'received' ||
    normalized === 'completed' ||
    normalized === 'qəbul edildi'
  );
}

function posPurchase(item: PosRecord, kind: PurchasePageKind): PurchaseRecord {
  const accepted = kind === 'receipts' || isReceived(item.is_received);
  const totalProducts = optionalNumber(
    item.total_products ?? item.total_product ?? item.total_received_product
  );
  const explicitReceivedQuantity = optionalNumber(
    item.received_quantity ?? item.total_received_product
  );
  return {
    id: id(item.id),
    purchaseNumber: text(item.purchase_number ?? item.number),
    supplierName: relationName(item.supplier) || text(item.supplier_name),
    warehouse: text(item.warehouse_name) || relationName(item.warehouse),
    date: text(item.date ?? item.receive_date),
    total: number(item.total),
    receivedQuantity:
      explicitReceivedQuantity ?? (accepted && kind !== 'returns' ? totalProducts : undefined),
    accepted,
    conflictProducts: optionalNumber(item.conflict_products),
    orderedQuantity: kind === 'orders' ? totalProducts : undefined,
    totalProducts,
    purchaseStatus: item.status === 'cancelled' ? 'cancelled' : accepted ? 'completed' : 'pending'
  };
}

async function warehouseId(name: string): Promise<number> {
  const warehouses = await posCollection('api/v100/admin/warehouses');
  const found = warehouses.find(
    (item) =>
      id(item.id) === Number(name) ||
      text(item.name).toLocaleLowerCase() === name.toLocaleLowerCase()
  );
  if (!found) throw new Error(`POS warehouse was not found: ${name}`);
  return id(found.id);
}

export async function getPurchaseOptions(): Promise<PurchaseOptions> {
  const [suppliers, warehouses, products, countries, regions, cities] = await Promise.all([
    posCollection('api/v100/admin/suppliers'),
    posCollection('api/v100/admin/warehouses'),
    posCollection('api/v100/admin/product-list'),
    getLocationOptions('countries'),
    getLocationOptions('states'),
    getLocationOptions('cities')
  ]);

  return {
    suppliers: suppliers.flatMap((item) => {
      const supplierId = id(item.id);
      const company = text(item.company).trim();
      const person = `${text(item.first_name)} ${text(item.last_name)}`.trim();
      const label = person || company || text(item.name).trim();
      return supplierId > 0 && label ? [{ value: String(supplierId), label, company }] : [];
    }),
    warehouses: warehouses.flatMap((item) => {
      const warehouseId = id(item.id);
      const name = text(item.name).trim();
      return warehouseId > 0 && name ? [{ value: name, label: name }] : [];
    }),
    products: products.flatMap((item) => {
      const productId = id(item.product_id ?? item.id);
      const name = text(item.product_name).trim() || relationName(item.product) || text(item.name);
      if (productId <= 0 || !name.trim()) return [];
      return [
        {
          id: productId,
          sku: text(item.sku ?? item.barcode),
          name: name.trim(),
          packageCount: Math.max(1, number(item.package_count, 1)),
          purchasePrice: number(item.price ?? item.purchase_price),
          salePrice: number(item.customer_buying_price ?? item.sale_price)
        }
      ];
    }),
    countries,
    regions,
    cities
  };
}

export async function getPurchases(kind: PurchasePageKind): Promise<PurchaseResponse> {
  const items = (await posCollection(`api/v100/admin/${purchasePaths[kind]}`)).map((item) =>
    posPurchase(item, kind)
  );
  return { success: true, items, total: items.length };
}

export function getPurchaseDetail(kind: PurchasePageKind, purchaseId: number): Promise<PosRecord> {
  const path =
    kind === 'receipts'
      ? `purchases/receive/show/${purchaseId}`
      : kind === 'returns'
        ? `purchases/return/show/${purchaseId}`
        : `purchases/${purchaseId}`;
  return posRequest<PosRecord>(`api/v100/admin/${path}`);
}

export async function createPurchase(values: PurchaseInput): Promise<PurchaseResponse> {
  const supplier = Number(values.supplierId);
  if (!Number.isInteger(supplier) || supplier < 1) throw new Error('Select a POS supplier');
  const productId = values.products.map((item) => item.productId);
  const quantity = values.products.map((item) => item.orderQuantity);
  const price = values.products.map((item) => item.purchasePrice);
  const subTotal = values.products.map((item) => item.orderQuantity * item.purchasePrice);
  await posRequest('api/v100/admin/purchases', {
    method: 'POST',
    body: JSON.stringify({
      submission_key: crypto.randomUUID(),
      supplier,
      warehouse: await warehouseId(values.warehouse),
      date: values.date,
      company: values.company || null,
      address_line_1: values.addressLine1 || null,
      address_line_2: values.addressLine2 || null,
      country: values.country || null,
      state: values.region || null,
      city: values.city || null,
      zipcode: values.postalCode || null,
      short_address: values.shortAddress || null,
      note: values.note || null,
      purchase_flow: 'order',
      purchase_payment_mode: values.purchaseType,
      ...(values.purchaseType === 'partial' ? { paid_amount: 0 } : {}),
      product_id: productId,
      quantity,
      price,
      sub_total: subTotal,
      sale_price: values.products.map((item) => item.salePrice),
      product_note: values.products.map((item) => item.note || ''),
      is_batch_product: values.products.map(() => false),
      total: subTotal.reduce((sum, current) => sum + current, 0)
    })
  });
  return getPurchases('list');
}

export async function importPurchases(file: File): Promise<PurchaseResponse> {
  const body = new FormData();
  body.append('import_file', file);
  body.append('submission_key', crypto.randomUUID());
  await posRequest('api/v100/admin/purchases/import', { method: 'POST', body });
  return getPurchases('list');
}

export async function downloadPurchaseImportTemplate(): Promise<{
  blob: Blob;
  fileName: string;
}> {
  const response = await posRawRequest('api/v100/admin/purchases/import-template');
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const quotedName = disposition.match(/filename="([^"]+)"/i)?.[1];
  return {
    blob: await response.blob(),
    fileName: encodedName ? decodeURIComponent(encodedName) : (quotedName ?? 'purchase-import.xlsx')
  };
}
