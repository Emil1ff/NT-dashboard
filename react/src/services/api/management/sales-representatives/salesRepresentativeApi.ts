import { apiDelete, apiGet, apiPost, apiPut, type ApiQuery } from '@services/api/core/apiClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { record, text, type PosRecord } from '@services/api/pos/posPayload';
import type { ManagementRecord } from '../managementTypes';

const path = 'api/v100/admin/sale-representatives';

interface BonusTier {
  min: number | null;
  max: number | null;
  percent: number;
}

export interface SalesRepresentativeEditOptions {
  name?: string;
  email?: string | null;
  bonus_method?: 1 | 2 | null;
  bonus_percent?: string | null;
  bonus_percent_tier_base?: string | null;
  bonus_tiers?: BonusTier[] | null;
}

export interface SalesRepresentativeInput extends Omit<
  SalesRepresentativeEditOptions,
  'bonus_tiers' | 'bonus_percent' | 'bonus_percent_tier_base'
> {
  bonus_percent?: number | null;
  bonus_percent_tier_base?: number | null;
  tiers?: BonusTier[];
}

export interface RepresentativeHistoryPage<T> {
  data: T[];
  current_page: number;
  last_page: number;
}

export interface RepresentativeBonusRecord {
  id: number;
  date?: string;
  invoice_id?: number;
  warehouse?: { id: number; name: string } | null;
  customer?: { first_name?: string; last_name?: string } | null;
  total_paid?: string | number | null;
  amount?: string;
}

export interface RepresentativePaymentRecord {
  id: number;
  payment_date?: string;
  amount?: string;
  payment_method?: 'cash' | 'card' | 'bank';
  warehouse_id?: number | null;
  reference?: string | null;
  note?: string | null;
  status?: 'completed' | 'cancelled';
  cancellation_note?: string | null;
  created_by?: number | null;
  can_cancel?: true;
}

export interface SalesRepresentativeDetail {
  representative: SalesRepresentativeEditOptions;
  warehouses: { id: number; name: string }[];
  bonus_amount?: string;
  bonus_count?: number;
  bonuses?: RepresentativeHistoryPage<RepresentativeBonusRecord>;
  payments?: RepresentativeHistoryPage<RepresentativePaymentRecord>;
  payment_summary?: { earned?: number; paid?: number; balance?: number };
}

function salesRepresentative(row: PosRecord): ManagementRecord {
  const tiers = Array.isArray(row.bonus_tiers) ? row.bonus_tiers.map(record) : [];
  return {
    id: text(row.id),
    name: text(row.name),
    email: text(row.email),
    bonusMethod: row.bonus_method === 2 ? 'staged' : row.bonus_method === 1 ? 'flat' : '',
    bonusPercent: row.bonus_percent == null ? '' : `${text(row.bonus_percent)}%`,
    bonusStages: tiers
      .map((tier) => `${text(tier.min, '0')} - ${text(tier.max, '\u221e')}: ${text(tier.percent)}%`)
      .join(', ')
  };
}

export async function getManagementSalesRepresentativePage(options: PosPageOptions = {}) {
  const page = await posPage(path, options);
  return {
    records: page.items.map(salesRepresentative),
    total: page.total,
    lastPage: page.lastPage
  };
}

export async function getManagementSalesRepresentatives(): Promise<ManagementRecord[]> {
  return (await getManagementSalesRepresentativePage()).records;
}

export function getSalesRepresentativeEditOptions(id: string, signal: AbortSignal) {
  return apiGet<SalesRepresentativeEditOptions>(`${path}/${id}/edit-options`, {
    signal
  });
}

export function getSalesRepresentativeDetail(id: string, query: ApiQuery, signal: AbortSignal) {
  return apiGet<SalesRepresentativeDetail>(`${path}/${id}`, { query, signal });
}

export async function saveManagementSalesRepresentative(
  representative: SalesRepresentativeInput,
  id?: string
): Promise<void> {
  if (id) await apiPut(`${path}/${id}`, representative);
  else await apiPost(path, representative);
}

export async function deleteManagementSalesRepresentative(id: string): Promise<void> {
  await apiDelete(`${path}/${id}`);
}

export interface RepresentativeBonusPaymentInput {
  request_key: string;
  amount: number;
  payment_date: string;
  payment_method: 'cash' | 'card' | 'bank';
  warehouse_id?: number;
  reference?: string;
  note?: string;
}

export function createRepresentativeBonusPayment(
  id: string,
  values: RepresentativeBonusPaymentInput
) {
  return apiPost(`${path}/${id}/bonus-payments`, values);
}

export function cancelRepresentativeBonusPayment(id: string, paymentId: number, note: string) {
  return apiPost(`${path}/${id}/bonus-payments/${paymentId}/cancel`, {
    cancellation_note: note
  });
}
