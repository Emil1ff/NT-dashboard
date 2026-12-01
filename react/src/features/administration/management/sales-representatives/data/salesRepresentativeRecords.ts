import {
  deleteManagementSalesRepresentative,
  getManagementSalesRepresentatives,
  saveManagementSalesRepresentative
} from '@services/api/management/managementApi';
import { isPosConfigured } from '@services/api/pos/posClient';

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

function saveLocalSalesRepresentativeRecord(
  record: Omit<SalesRepresentativeRecord, 'id'>,
  id?: string
): SalesRepresentativeRecord[] {
  const { password: _password, ...safeRecord } = record;
  const records = readSalesRepresentativeRecords();
  const next = id
    ? records.map((current) => (current.id === id ? { id, ...safeRecord } : current))
    : [...records, { id: crypto.randomUUID(), ...safeRecord }];
  writeSalesRepresentativeRecords(next);
  return next;
}

function removeLocalSalesRepresentativeRecord(id: string): SalesRepresentativeRecord[] {
  const records = readSalesRepresentativeRecords().filter((record) => record.id !== id);
  writeSalesRepresentativeRecords(records);
  return records;
}

export async function loadSalesRepresentativeRecords(): Promise<SalesRepresentativeRecord[]> {
  if (!isPosConfigured()) return readSalesRepresentativeRecords();
  return getManagementSalesRepresentatives();
}

export async function saveSalesRepresentativeRecord(
  record: Omit<SalesRepresentativeRecord, 'id'>,
  representativeId?: string
): Promise<void> {
  if (!isPosConfigured()) {
    saveLocalSalesRepresentativeRecord(record, representativeId);
    return;
  }
  await saveManagementSalesRepresentative(record, representativeId);
}

export async function removeSalesRepresentativeRecord(representativeId: string): Promise<void> {
  if (!isPosConfigured()) {
    removeLocalSalesRepresentativeRecord(representativeId);
    return;
  }
  await deleteManagementSalesRepresentative(representativeId);
}

function writeSalesRepresentativeRecords(records: SalesRepresentativeRecord[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Keep the in-memory table usable when storage is unavailable.
  }
}
