import type { SalesRepresentativeInput } from '@services/api/management/sales-representatives/salesRepresentativeApi';
import {
  deleteManagementSalesRepresentative,
  getManagementSalesRepresentatives,
  saveManagementSalesRepresentative
} from '@services/api/management/managementApi';

export interface SalesRepresentativeRecord {
  id: string;
  [key: string]: string;
}

export async function loadSalesRepresentativeRecords(): Promise<SalesRepresentativeRecord[]> {
  return getManagementSalesRepresentatives();
}

export async function saveSalesRepresentativeRecord(
  record: SalesRepresentativeInput,
  representativeId?: string
): Promise<void> {
  await saveManagementSalesRepresentative(record, representativeId);
}

export async function removeSalesRepresentativeRecord(representativeId: string): Promise<void> {
  await deleteManagementSalesRepresentative(representativeId);
}
