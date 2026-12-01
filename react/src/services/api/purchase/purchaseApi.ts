import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  PurchaseInput,
  PurchasePageKind,
  PurchaseRecord,
  PurchaseResponse
} from './purchaseTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, number, relationName, text, type PosRecord } from '@services/api/pos/posPayload';

const purchasePaths: Record<PurchasePageKind, string> = {
  list: 'purchases',
  orders: 'purchases',
  receipts: 'purchases/receive/list',
  returns: 'purchases/return/list'
};

function posPurchase(item: PosRecord): PurchaseRecord {
  return {
    id: id(item.id),
    purchaseNumber: text(item.purchase_number ?? item.number),
    supplierName: relationName(item.supplier),
    warehouse: text(item.warehouse_name) || relationName(item.warehouse),
    date: text(item.date),
    total: number(item.total),
    receivedQuantity: number(item.received_quantity),
    accepted: item.is_received === true,
    conflictProducts: number(item.conflict_products),
    totalProducts: number(item.total_product),
    purchaseStatus:
      item.status === 'cancelled'
        ? 'cancelled'
        : item.is_received === true
          ? 'completed'
          : 'pending'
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

const storagePrefix = 'nt-dashboard-purchases';
const memoryRecords: Record<PurchasePageKind, PurchaseRecord[]> = {
  list: [],
  orders: [],
  receipts: [],
  returns: []
};

function storageKey(kind: PurchasePageKind) {
  return `${storagePrefix}-${kind}`;
}

function readRecords(kind: PurchasePageKind) {
  const records = readLocalRecords(storageKey(kind), memoryRecords[kind]);
  memoryRecords[kind] = records;
  return records;
}

function response(items: PurchaseRecord[]): PurchaseResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getPurchases(kind: PurchasePageKind): Promise<PurchaseResponse> {
  if (isPosConfigured()) {
    const items = (await posCollection(`api/v100/admin/${purchasePaths[kind]}`)).map(posPurchase);
    return { success: true, items, total: items.length };
  }
  return response(readRecords(kind));
}

export function getPurchaseDetail(kind: PurchasePageKind, purchaseId: number): Promise<PosRecord> {
  if (!isPosConfigured()) {
    const item = readRecords(kind).find((purchase) => purchase.id === purchaseId);
    return Promise.resolve((item ?? {}) as unknown as PosRecord);
  }
  const path =
    kind === 'receipts'
      ? `purchases/receive/show/${purchaseId}`
      : kind === 'returns'
        ? `purchases/return/show/${purchaseId}`
        : `purchases/${purchaseId}`;
  return posRequest<PosRecord>(`api/v100/admin/${path}`);
}

export async function createPurchase(values: PurchaseInput): Promise<PurchaseResponse> {
  if (isPosConfigured()) {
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
  const records = readRecords('list');
  const id = records.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  const totalProducts = values.products.reduce((sum, item) => sum + item.orderQuantity, 0);
  const total = values.products.reduce(
    (sum, item) => sum + item.orderQuantity * item.purchasePrice,
    0
  );
  const record: PurchaseRecord = {
    id,
    purchaseNumber: `PUR-${String(id).padStart(5, '0')}`,
    supplierName: values.supplierName,
    warehouse: values.warehouse,
    date: values.date,
    total,
    receivedQuantity: 0,
    accepted: false,
    conflictProducts: 0,
    totalProducts
  };

  const nextRecords = [record, ...records];
  memoryRecords.list = nextRecords;
  saveLocalRecords(storageKey('list'), nextRecords);
  return response(nextRecords);
}
