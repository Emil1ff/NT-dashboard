import { apiGet, type ApiQuery } from '@services/api/core/apiClient';
import type { ListPageRequest } from '@shared/lib/listPageRequest';
import { lastPage, number, record, rows, total, type PosRecord } from './posPayload';

function collectionPage(value: unknown): unknown {
  const envelope = record(value);
  const data = record(envelope.data);
  const nestedPage = ['items', 'data', 'results', 'records'].some((key) =>
    Array.isArray(data[key])
  );
  if (typeof envelope.status === 'boolean' || typeof envelope.success === 'boolean' || nestedPage) {
    return envelope.data;
  }
  return value;
}

export type PosPageOptions = ListPageRequest;

export interface PosPage {
  items: PosRecord[];
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
}

/** Read exactly one backend page. Page navigation must never preload subsequent pages. */
export async function posPage(path: string, options: PosPageOptions = {}): Promise<PosPage> {
  const requestedPage = Math.max(1, options.page ?? 1);
  const requestedPerPage = Math.max(1, options.perPage ?? 20);
  const payload = collectionPage(
    await apiGet<unknown>(path, {
      signal: options.signal,
      query: {
        ...options.query,
        page: requestedPage,
        per_page: requestedPerPage
      },
      preserveEnvelope: true
    })
  );
  const container = record(payload);
  const meta = record(container.meta ?? container.pagination);
  const items = rows(payload);
  const page = Math.max(
    1,
    number(container.current_page ?? meta.current_page ?? meta.page, requestedPage)
  );
  const perPage = Math.max(1, number(container.per_page ?? meta.per_page, requestedPerPage));

  return {
    items,
    page,
    perPage,
    total: number(meta.total, total(payload, items.length)),
    lastPage: Math.max(1, number(meta.last_page, lastPage(payload)))
  };
}

/**
 * Read a single, bounded page for select options and other small lookups.
 * Paginated screens must use posPage so their current page and total stay explicit.
 */
export async function posCollection(
  path: string,
  query: ApiQuery = {},
  signal?: AbortSignal
): Promise<PosRecord[]> {
  return (await posPage(path, { page: 1, perPage: 100, query, signal })).items;
}

export function nameLookupQuery(search: string, operator: 'iLike' | 'eq' = 'iLike'): ApiQuery {
  return {
    list_filters: search ? JSON.stringify([{ id: 'name', operator, value: search }]) : undefined
  };
}
