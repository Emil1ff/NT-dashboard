import { posRequest } from './posClient';
import { lastPage, rows, type PosRecord } from './posPayload';

/** Read all pages for small administrative lists consumed by dashboard filters. */
export async function posCollection(path: string): Promise<PosRecord[]> {
  const first = await posRequest<unknown>(path, { query: { page: 1 } });
  const all = rows(first);
  const pages = lastPage(first);
  if (pages > 100) throw new Error('POS result has too many pages for this view');
  for (let page = 2; page <= pages; page += 1) {
    all.push(...rows(await posRequest<unknown>(path, { query: { page } })));
  }
  return all;
}
