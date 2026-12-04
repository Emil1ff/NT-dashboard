import type { Locale } from '@core/i18n/i18n';
import { posRawRequest, posRequest } from '@services/api/pos/posClient';

export type CashReportTab = 'cash_method' | 'accounting_method';
export type CashReportExport = 'csv' | 'xlsx' | 'pdf';

interface CashReportFilters {
  from_date?: string;
  to_date?: string;
  report_period?: 'all';
}

export interface CashReportQuery extends CashReportFilters {
  tab?: CashReportTab;
  locale: Locale;
}

export interface CashReportData {
  active_tab: CashReportTab;
  available_tabs: CashReportTab[];
  filters: CashReportFilters;
  can_filter_dates: boolean;
  can_export: boolean;
  columns: string[];
  transactions: Record<string, string | number | null>[];
  summary_cards: { label: string; value: number }[];
  page: number;
  last_page: number;
  total: number;
}

export function getCashReport(
  query: CashReportQuery & { page: number; per_page: number },
  signal?: AbortSignal
) {
  return posRequest<CashReportData>('api/v100/admin/cashbox/report/dashboard', {
    query: { ...query },
    signal
  });
}

export async function downloadCashReport(format: CashReportExport, query: CashReportQuery) {
  const response = await posRawRequest(`api/v100/admin/cashbox/report/export/${format}`, {
    query: { ...query }
  });
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = `cash-report.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
