export interface ManagementRecord {
  id: string;
  [key: string]: string;
}

export type ManagementRecordKind = 'roles' | 'stores' | 'salesRepresentatives';

const STORAGE_PREFIX = 'nt-dashboard-management-';

const defaultRecords: Record<ManagementRecordKind, ManagementRecord[]> = {
  roles: [
    { id: '1', name: 'Super Admin' },
    { id: '2', name: 'Admin' },
    { id: '3', name: 'Manager' },
    { id: '4', name: 'Satıcı' },
    { id: '5', name: 'Anbar Useri' }
  ],
  stores: [
    {
      id: '1',
      code: 'DEFAULT',
      name: 'Default Store',
      address: '—',
      phone: '12345678',
      status: 'active'
    }
  ],
  salesRepresentatives: []
};

function cloneDefaults(kind: ManagementRecordKind): ManagementRecord[] {
  return defaultRecords[kind].map((record) => ({ ...record }));
}

export function readManagementRecords(kind: ManagementRecordKind): ManagementRecord[] {
  try {
    const stored = window.localStorage.getItem(`${STORAGE_PREFIX}${kind}`);
    if (!stored) return cloneDefaults(kind);
    const records = JSON.parse(stored) as unknown;
    return Array.isArray(records) ? (records as ManagementRecord[]) : cloneDefaults(kind);
  } catch {
    return cloneDefaults(kind);
  }
}

export function saveManagementRecord(
  kind: ManagementRecordKind,
  record: Omit<ManagementRecord, 'id'>,
  id?: string
): ManagementRecord[] {
  const records = readManagementRecords(kind);
  const nextRecords = id
    ? records.map((current) => (current.id === id ? { id, ...record } : current))
    : [...records, { id: crypto.randomUUID(), ...record }];
  writeManagementRecords(kind, nextRecords);
  return nextRecords;
}

export function removeManagementRecord(kind: ManagementRecordKind, id: string): ManagementRecord[] {
  const records = readManagementRecords(kind).filter((record) => record.id !== id);
  writeManagementRecords(kind, records);
  return records;
}

function writeManagementRecords(kind: ManagementRecordKind, records: ManagementRecord[]): void {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${kind}`, JSON.stringify(records));
  } catch {
    // The in-memory table remains usable when browser storage is unavailable.
  }
}
