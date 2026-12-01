export type PosRecord = Record<string, unknown>;

export function record(value: unknown): PosRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as PosRecord) : {};
}

export function rows(value: unknown): PosRecord[] {
  if (Array.isArray(value)) return value.map(record);
  const container = record(value);
  for (const key of ['data', 'items', 'results', 'records']) {
    if (Array.isArray(container[key])) return (container[key] as unknown[]).map(record);
  }
  return [];
}

export function total(value: unknown, fallback: number): number {
  const container = record(value);
  const count = container.total ?? record(container.meta).total;
  return typeof count === 'number' ? count : fallback;
}

export function lastPage(value: unknown): number {
  const container = record(value);
  return number(container.last_page ?? record(container.meta).last_page, 1);
}

export function text(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

export function requiredText(value: unknown, entity = 'POS record'): string {
  const parsed = text(value).trim();
  if (!parsed) throw new Error(`${entity} is missing a canonical name`);
  return parsed;
}

export function number(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(text(value));
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function id(value: unknown): number {
  return number(value);
}

export function requiredId(value: unknown, entity = 'POS record'): number {
  const parsed = id(value);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new Error(`${entity} is missing a valid id`);
  return parsed;
}

export function status(value: unknown): 'active' | 'inactive' {
  return value === false || value === 0 || value === '0' || value === 'inactive'
    ? 'inactive'
    : 'active';
}

export function relationName(value: unknown): string {
  const item = record(value);
  if (item.name !== undefined || item.label !== undefined) return text(item.name ?? item.label);
  return typeof value === 'string' || typeof value === 'number' ? text(value) : '';
}
