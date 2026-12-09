import { record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

export function marketingData(value: unknown): unknown {
  const response = record(value);
  if (response.status === false) throw new Error(text(response.message, 'POS request failed'));
  return Object.hasOwn(response, 'data') ? response.data : value;
}

export function marketingRecord(value: unknown): PosRecord {
  return record(marketingData(value));
}

export function marketingRows(value: unknown): PosRecord[] {
  return rows(marketingData(value));
}
