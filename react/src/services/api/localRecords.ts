/** Browser-local persistence for the dashboard's demo CRUD collections. */
export function readLocalRecords<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return [...fallback];
  try {
    const value = localStorage.getItem(key);
    if (!value) return [...fallback];
    const records: unknown = JSON.parse(value);
    return Array.isArray(records) ? (records as T[]) : [...fallback];
  } catch {
    return [...fallback];
  }
}

export function saveLocalRecords<T>(key: string, records: readonly T[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    // Keep the in-memory data usable if storage is unavailable or full.
  }
}
