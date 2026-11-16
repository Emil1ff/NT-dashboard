export interface StoreRecord {
  id: string;
  [key: string]: string;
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

export function saveStoreRecord(record: Omit<StoreRecord, 'id'>, id?: string): StoreRecord[] {
  const records = readStoreRecords();
  const next = id
    ? records.map((current) => (current.id === id ? { id, ...record } : current))
    : [...records, { id: crypto.randomUUID(), ...record }];
  writeStoreRecords(next);
  return next;
}

export function removeStoreRecord(id: string): StoreRecord[] {
  const records = readStoreRecords().filter((record) => record.id !== id);
  writeStoreRecords(records);
  return records;
}

function writeStoreRecords(records: StoreRecord[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Keep the in-memory table usable when storage is unavailable.
  }
}
