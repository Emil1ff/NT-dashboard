import { posRequest } from '@services/api/pos/posClient';
import { number, record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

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

function reportPage(value: unknown): unknown {
  const response = record(value);
  if (typeof response.status === 'boolean' || typeof response.success === 'boolean') {
    return response.data;
  }
  const nested = record(response.data);
  return Array.isArray(nested.items) ? nested : value;
}

export async function reportCollection(path: string): Promise<PosRecord[]> {
  const first = reportPage(
    await posRequest<unknown>(path, {
      query: { page: 1, per_page: 100 },
      preserveEnvelope: true
    })
  );
  const items = rows(first);
  const payload = record(first);
  const pages = Math.max(1, number(payload.last_page ?? record(payload.meta).last_page, 1));
  if (pages > 100) throw new Error('POS result has too many pages for this view');
  for (let page = 2; page <= pages; page += 1) {
    items.push(
      ...rows(
        reportPage(
          await posRequest<unknown>(path, {
            query: { page, per_page: 100 },
            preserveEnvelope: true
          })
        )
      )
    );
  }
  return items;
}
