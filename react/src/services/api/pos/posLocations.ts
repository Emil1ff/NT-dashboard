import type { LookupPageLoader } from '@shared/lib/lookupPage';
import { posRequest } from './posClient';
import { nameLookupQuery, posPage } from './posCollection';
import { id, record, relationName, text, type PosRecord } from './posPayload';

type LocationKind = 'countries' | 'states' | 'cities';

const locationPath = (kind: LocationKind) => `api/v100/admin/${kind}`;

export function locationPage(kind: LocationKind, values: 'id' | 'text'): LookupPageLoader {
  return async ({ search, page, signal }) => {
    const result = await posPage(locationPath(kind), {
      page,
      signal,
      query: nameLookupQuery(search)
    });
    return {
      options: result.items.flatMap((item) => {
        const label = text(item.name).trim();
        const value = values === 'id' ? text(item.id) : locationText(item, kind);
        return label && value ? [{ value, label }] : [];
      }),
      lastPage: result.lastPage
    };
  };
}

function locationText(item: PosRecord, kind: LocationKind): string {
  return kind === 'countries'
    ? text(item.shortname || item.name)
        .trim()
        .toLocaleLowerCase()
    : text(item.name).trim();
}

export async function locationId(value: string, kind: LocationKind): Promise<number | null> {
  const input = value.trim();
  if (!input || input.toLocaleLowerCase() === 'other') return null;
  if (/^\d+$/.test(input)) return Number(input);

  const filters = [{ id: 'name', operator: 'eq', value: input }];
  if (kind === 'countries') filters.unshift({ id: 'shortname', operator: 'eq', value: input });
  const { items } = await posPage(locationPath(kind), {
    perPage: 2,
    query: { list_filters: JSON.stringify(filters), list_join: 'or' }
  });
  const match = items.find((item) =>
    [item.name, item.shortname].some(
      (candidate) => text(candidate).trim().toLocaleLowerCase() === input.toLocaleLowerCase()
    )
  );
  if (!match) throw new Error(`POS location was not found: ${input}`);
  return id(match.id);
}

export function locationIdentifier(value: unknown): string {
  return text(record(value).id).trim() || relationName(value).trim();
}

export async function locationValue(value: unknown, kind: LocationKind): Promise<string> {
  const relation = typeof value === 'object' ? relationName(value) : '';
  const rawValue = locationIdentifier(value);
  if (relation || !/^\d+$/.test(rawValue)) return relation || rawValue;
  try {
    const item = await posRequest<PosRecord>(`${locationPath(kind)}/${rawValue}`);
    return text(item.name).trim() || rawValue;
  } catch {
    return rawValue;
  }
}
