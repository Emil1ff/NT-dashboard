import type { OverviewPeriodFilter, OverviewPeriodMode } from '@services/api/overview/overviewTypes';

const periodModes = new Set<OverviewPeriodMode>(['today', 'month', 'custom', 'all']);

function dateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function periodRange(mode: OverviewPeriodMode): OverviewPeriodFilter {
  if (mode === 'all') return { mode };
  const now = new Date();
  if (mode === 'today') {
    const today = dateInputValue(now);
    return { mode, fromDate: today, toDate: today };
  }
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  return { mode, fromDate: dateInputValue(from), toDate: dateInputValue(now) };
}

export function savedPeriodFilter(preferenceKey: string | null): OverviewPeriodFilter {
  if (!preferenceKey || typeof window === 'undefined') return { mode: 'all' };
  try {
    const value = JSON.parse(
      sessionStorage.getItem(`${preferenceKey}:period`) ?? '{}'
    ) as Partial<OverviewPeriodFilter>;
    if (!value.mode || !periodModes.has(value.mode)) return { mode: 'all' };
    if (value.mode !== 'custom') return periodRange(value.mode);
    if (!value.fromDate || !value.toDate || value.fromDate > value.toDate) {
      return { mode: 'all' };
    }
    return { mode: value.mode, fromDate: value.fromDate, toDate: value.toDate };
  } catch {
    return { mode: 'all' };
  }
}
