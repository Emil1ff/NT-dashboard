import { posPage } from '@services/api/pos/posCollection';
import { record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

export function reportData(value: unknown): unknown {
  const response = record(value);
  if (response.status === false) throw new Error(text(response.message, 'POS request failed'));
  return Object.hasOwn(response, 'data') ? response.data : value;
}

export function reportRecord(value: unknown): PosRecord {
  return record(value);
}

export function reportRows(value: unknown): PosRecord[] {
  return rows(reportData(value));
}

export async function reportCollection(path: string): Promise<PosRecord[]> {
  return (await posPage(path, { page: 1, perPage: 100 })).items;
}
