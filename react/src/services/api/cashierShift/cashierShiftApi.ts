import type { PosPageOptions } from '@services/api/pos/posCollection';
import { apiGet, apiPost, apiPut } from '@services/api/core/apiClient';
import { posPage } from '@services/api/pos/posCollection';

const shiftsPath = 'api/v100/admin/cashier-shifts';

export interface CashierShift {
  id: number;
  status: 'open' | 'closed' | 'pending_approval';
  cashier_name?: string;
  store_name?: string;
  opened_at?: string;
  closed_at?: string;
  opening_amount?: number | string;
  expected_closing_amount?: number | string;
  counted_closing_amount?: number | string;
  variance_amount?: number | string;
  handover_amount?: number | string;
  handover_status?: 'pending' | 'accepted' | 'rejected';
  handover_id?: number;
  closing_note?: string;
}

export interface CashierShiftDetails {
  shift: CashierShift;
  allowed: Partial<
    Record<'close' | 'closing_note' | 'approve' | 'correct' | 'branch_funding', true>
  >;
}

export async function getCashierShifts(
  page: number,
  perPage: number,
  status?: string,
  signal?: AbortSignal,
  tableQuery?: PosPageOptions['query']
) {
  const result = await posPage(shiftsPath, {
    page,
    perPage,
    signal,
    query: { ...tableQuery, status }
  });
  return { ...result, items: result.items as unknown as CashierShift[] };
}

export function getCashierShift(id: number, signal?: AbortSignal) {
  return apiGet<CashierShiftDetails>(`${shiftsPath}/${id}`, { signal });
}

export function closeCashierShift(id: number, amount: string, note?: string) {
  return apiPost<CashierShift>(`${shiftsPath}/${id}/close`, {
    counted_closing_amount: amount,
    closing_note: note
  });
}

export function acceptCashierHandover(id: number) {
  return apiPost(`api/v100/admin/cashier-shift-handovers/${id}/accept`);
}

export function approveCashierVariance(id: number, note: string, branchRefundFunding: boolean) {
  return apiPost<CashierShift>(`${shiftsPath}/${id}/approve-variance`, {
    note,
    resolution: branchRefundFunding ? 'branch_refund_funding' : undefined
  });
}

export function correctCashierVariance(id: number, amount: string, note: string, key: string) {
  return apiPost<CashierShift>(`${shiftsPath}/${id}/correct-variance`, {
    recovered_amount: amount,
    note,
    submission_key: key
  });
}

interface ShiftOperator {
  id: number;
  name: string;
}

export interface ShiftSetting {
  id: number;
  user?: ShiftOperator;
  default_opening_amount?: number | string | null;
  active?: boolean;
  handover_recipient_mode?: 'store_manager' | 'user';
  handover_recipient?: ShiftOperator | null;
}

export interface ShiftSettings {
  total: number;
  data: ShiftSetting[];
  options: {
    can_edit: boolean;
    can_edit_recipient: boolean;
    cashiers: ShiftOperator[];
    recipients: ShiftOperator[];
  };
}

export function getShiftSettings(options: PosPageOptions = {}) {
  return apiGet<ShiftSettings>(`${shiftsPath}/settings`, {
    signal: options.signal,
    query: {
      ...options.query,
      include_options: 1,
      page: options.page ?? 1,
      per_page: options.perPage ?? 20
    },
    preserveEnvelope: true
  });
}

export function saveShiftSetting(payload: {
  user_id: number;
  store_id: number;
  default_opening_amount: string | null;
  active: boolean;
  handover_recipient_mode?: string;
  handover_recipient_user_id?: number;
}) {
  return apiPut<ShiftSetting>(`${shiftsPath}/settings`, payload);
}
