export interface RoleRecord {
  id: string;
  [key: string]: string;
}

const storageKey = 'nt-dashboard-management-roles';
const defaults: RoleRecord[] = [
  { id: '1', name: 'Super Admin' },
  { id: '2', name: 'Admin' },
  { id: '3', name: 'Manager' },
  { id: '4', name: 'Satıcı' },
  { id: '5', name: 'Anbar Useri' }
];

export function readRoleRecords(): RoleRecord[] {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return defaults.map((record) => ({ ...record }));
    const records = JSON.parse(stored) as unknown;
    return Array.isArray(records) ? (records as RoleRecord[]) : [...defaults];
  } catch {
    return defaults.map((record) => ({ ...record }));
  }
}

export function saveRoleRecord(record: Omit<RoleRecord, 'id'>, id?: string): RoleRecord[] {
  const records = readRoleRecords();
  const next = id
    ? records.map((current) => (current.id === id ? { id, ...record } : current))
    : [...records, { id: crypto.randomUUID(), ...record }];
  writeRoleRecords(next);
  return next;
}

export function removeRoleRecord(id: string): RoleRecord[] {
  const records = readRoleRecords().filter((record) => record.id !== id);
  writeRoleRecords(records);
  return records;
}

function writeRoleRecords(records: RoleRecord[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Keep the in-memory table usable when storage is unavailable.
  }
}
