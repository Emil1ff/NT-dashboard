import { posCollection } from './posCollection';
import { id, record, relationName, text, type PosRecord } from './posPayload';

type LocationKind = 'countries' | 'states' | 'cities';

export interface PosLocationOption {
  value: string;
  label: string;
}

const locationCollections = new Map<LocationKind, Promise<PosRecord[]>>();

function locationItems(kind: LocationKind): Promise<PosRecord[]> {
  const cached = locationCollections.get(kind);
  if (cached) return cached;
  const pending = posCollection(`api/v100/admin/${kind}`).catch((error: unknown) => {
    locationCollections.delete(kind);
    throw error;
  });
  locationCollections.set(kind, pending);
  return pending;
}

function locationCandidates(item: PosRecord, kind: LocationKind): unknown[] {
  return kind === 'countries'
    ? [item.name, item.shortname, item.code, item.iso2, item.iso_code]
    : [item.name];
}

/** Load select options from the POS location catalogs without inventing local entries. */
export async function getLocationOptions(kind: LocationKind): Promise<PosLocationOption[]> {
  const options = (await locationItems(kind)).flatMap((item) => {
    const label = text(item.name ?? item.shortname).trim();
    if (!label) return [];
    const value =
      kind === 'countries'
        ? text(item.shortname ?? item.code ?? item.iso2 ?? item.name)
            .trim()
            .toLocaleLowerCase()
        : label;
    return value ? [{ value, label }] : [];
  });
  return options.filter(
    (option, index) => options.findIndex((candidate) => candidate.value === option.value) === index
  );
}

/** Resolve dashboard text inputs to the numeric location IDs required by POS. */
export async function locationId(value: string, kind: LocationKind): Promise<number | null> {
  const input = value.trim();
  if (!input || input.toLocaleLowerCase() === 'other') return null;
  if (/^\d+$/.test(input)) return Number(input);
  const items = await locationItems(kind);
  const normalizedInput = input.toLocaleLowerCase();
  const match = items.find((item) =>
    locationCandidates(item, kind).some(
      (candidate) => text(candidate).trim().toLocaleLowerCase() === normalizedInput
    )
  );
  if (!match) throw new Error(`POS location was not found: ${input}`);
  return id(match.id);
}

/** Convert API location IDs/relations back to the values used by dashboard forms. */
export async function locationValue(value: unknown, kind: LocationKind): Promise<string> {
  const relation = relationName(value);
  const rawValue = relation || text(record(value).id ?? value).trim();
  if (!rawValue) return '';
  const normalizedValue = rawValue.toLocaleLowerCase();
  let items: PosRecord[];
  try {
    items = await locationItems(kind);
  } catch {
    return rawValue;
  }
  const match = items.find(
    (item) =>
      id(item.id) === Number(rawValue) ||
      locationCandidates(item, kind).some(
        (candidate) => text(candidate).trim().toLocaleLowerCase() === normalizedValue
      )
  );
  if (!match) return rawValue;
  if (kind === 'countries')
    return text(match.shortname ?? match.name)
      .trim()
      .toLocaleLowerCase();
  return text(match.name).trim();
}
