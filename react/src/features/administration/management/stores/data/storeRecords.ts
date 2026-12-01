import {
  deleteManagementStore,
  getManagementStores,
  saveManagementStore
} from '@services/api/management/managementApi';
import { isPosConfigured } from '@services/api/pos/posClient';

export interface StoreRecord {
  id: string;
  [key: string]: string;
}

export interface StoreFormOption {
  value: string;
  label: string;
}

export interface StoreFormOptions {
  managers: StoreFormOption[];
  cashiers: StoreFormOption[];
  warehouses: StoreFormOption[];
}

export interface StoreManagementData {
  records: StoreRecord[];
  options: StoreFormOptions;
}

const storageKey = 'nt-dashboard-management-stores';
const defaults: StoreRecord[] = [
  {
    id: '1',
    code: 'DEFAULT',
    name: 'Default Store',
    address: '—',
    phone: '12345678',
    status: 'active'
  }
];

export function readStoreRecords(): StoreRecord[] {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return defaults.map((record) => ({ ...record }));
    const records = JSON.parse(stored) as unknown;
    return Array.isArray(records) ? (records as StoreRecord[]) : [...defaults];
  } catch {
    return defaults.map((record) => ({ ...record }));
  }
}

function saveLocalStoreRecord(record: Omit<StoreRecord, 'id'>, id?: string): StoreRecord[] {
  const records = readStoreRecords();
  const next = id
    ? records.map((current) => (current.id === id ? { id, ...record } : current))
    : [...records, { id: crypto.randomUUID(), ...record }];
  writeStoreRecords(next);
  return next;
}

function removeLocalStoreRecord(id: string): StoreRecord[] {
  const records = readStoreRecords().filter((record) => record.id !== id);
  writeStoreRecords(records);
  return records;
}

const localOptions: StoreFormOptions = {
  managers: [{ value: 'manager-1', label: 'Manager' }],
  cashiers: [{ value: 'cashier-1', label: 'Kassir 1' }],
  warehouses: [{ value: 'main', label: 'Main warehouse' }]
};

export async function loadStoreManagementData(): Promise<StoreManagementData> {
  if (!isPosConfigured()) return { records: readStoreRecords(), options: localOptions };
  return getManagementStores();
}

export async function saveStoreRecord(
  store: Omit<StoreRecord, 'id'>,
  storeId?: string
): Promise<void> {
  if (!isPosConfigured()) {
    saveLocalStoreRecord(store, storeId);
    return;
  }
  await saveManagementStore(store, storeId);
}

export async function removeStoreRecord(storeId: string): Promise<void> {
  if (!isPosConfigured()) {
    removeLocalStoreRecord(storeId);
    return;
  }
  await deleteManagementStore(storeId);
}

function writeStoreRecords(records: StoreRecord[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Keep the in-memory table usable when storage is unavailable.
  }
}
