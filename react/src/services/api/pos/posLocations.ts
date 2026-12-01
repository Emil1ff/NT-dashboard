import { posCollection } from './posCollection';
import { id, text } from './posPayload';

/** Resolve dashboard text inputs to the numeric location IDs required by POS. */
export async function locationId(value: string, kind: 'countries' | 'states' | 'cities'): Promise<number | null> {
  const input = value.trim();
  if (!input) return null;
  if (/^\d+$/.test(input)) return Number(input);
  const items = await posCollection(`api/v100/admin/${kind}`);
  const match = items.find((item) => text(item.name).toLocaleLowerCase() === input.toLocaleLowerCase());
  if (!match) throw new Error(`POS location was not found: ${input}`);
  return id(match.id);
}
