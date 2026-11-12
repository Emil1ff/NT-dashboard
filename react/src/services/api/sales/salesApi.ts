import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { SaleInput, SaleRecord, SalesResponse } from './salesTypes';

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
  return response(readRecords());
}

export async function createSale(values: SaleInput): Promise<SalesResponse> {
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
