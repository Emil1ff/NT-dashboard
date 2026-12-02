import { apiGet } from '@services/api/core/apiClient';
import { lastPage, record, rows, type PosRecord } from './posPayload';

function collectionPage(value: unknown): unknown {
  const envelope = record(value);
  return typeof envelope.status === 'boolean' || typeof envelope.success === 'boolean'
    ? envelope.data
    : value;
}

/** Read all pages for small administrative lists consumed by dashboard filters. */
export async function posCollection(path: string): Promise<PosRecord[]> {
  const first = collectionPage(
    await apiGet<unknown>(path, { query: { page: 1 }, preserveEnvelope: true })
  );
  const all = rows(first);
  const pages = lastPage(first);
  if (pages > 100) throw new Error('POS result has too many pages for this view');
  for (let page = 2; page <= pages; page += 1) {
    all.push(
      ...rows(
        collectionPage(await apiGet<unknown>(path, { query: { page }, preserveEnvelope: true }))
      )
    );
  }
  return all;
}
