export interface SalesRepresentativeRecord {
  id: string;
  [key: string]: string;
}

const storageKey = 'nt-dashboard-management-salesRepresentatives';

export function readSalesRepresentativeRecords(): SalesRepresentativeRecord[] {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return [];
    const records = JSON.parse(stored) as unknown;
    return Array.isArray(records) ? (records as SalesRepresentativeRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSalesRepresentativeRecord(
  record: Omit<SalesRepresentativeRecord, 'id'>,
  id?: string
): SalesRepresentativeRecord[] {
  const records = readSalesRepresentativeRecords();
  const next = id
    ? records.map((current) => (current.id === id ? { id, ...record } : current))
    : [...records, { id: crypto.randomUUID(), ...record }];
  writeSalesRepresentativeRecords(next);
  return next;
}

export function removeSalesRepresentativeRecord(id: string): SalesRepresentativeRecord[] {
  const records = readSalesRepresentativeRecords().filter((record) => record.id !== id);
  writeSalesRepresentativeRecords(records);
  return records;
}

function writeSalesRepresentativeRecords(records: SalesRepresentativeRecord[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Keep the in-memory table usable when storage is unavailable.
  }
}
