import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  PurchaseInput,
  PurchasePageKind,
  PurchaseRecord,
  PurchaseResponse
} from './purchaseTypes';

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
  return response(readRecords(kind));
}

export async function createPurchase(values: PurchaseInput): Promise<PurchaseResponse> {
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
