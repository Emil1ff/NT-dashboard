import { apiGet, apiPut } from '@services/api/core/apiClient';
import type { ListPageRequest } from '@shared/lib/listPageRequest';
import type { ModuleRequestStatus } from '../module-store/moduleStoreApi';

const path = 'api/v100/admin/module-management';

export interface ManagedModule {
  key: string;
  name: string;
  is_active: boolean;
  is_sellable: boolean;
  active_branch_count: number;
  active_branches: { id: number; name: string }[];
  price_label: string | null;
  period_label: string | null;
}

export interface ModulePurchase {
  id: number;
  module_key: string;
  module_name: string;
  status: ModuleRequestStatus;
  store_id: number | null;
  branch_available: boolean;
  store_name?: string | null;
  requested_by: number;
  requester_name?: string | null;
  contact_note?: string | null;
  payment_confirmed_at?: string | null;
  payment_confirmed_by_name?: string | null;
  review_reason?: string | null;
  created_at: string;
  expires_at?: string | null;
  terms: {
    price: string | null;
    currency: string;
    billing_period: ModuleBillingPeriod;
    payment_required: boolean;
  };
}

export type ModuleBillingPeriod = 'monthly' | 'yearly' | 'one_time';
export interface ModulePriceInput {
  price: string | null;
  currency: string;
  billing_period: ModuleBillingPeriod;
  is_sellable: boolean;
  summary: string;
  description: string;
}

export interface RequestReviewInput {
  status: Exclude<ModuleRequestStatus, 'pending'>;
  validity?: 'months' | 'date' | 'unlimited';
  duration_months?: number;
  expires_at?: string;
  reason?: string;
}

type CatalogResponse = {
  modules: ManagedModule[];
  modules_meta: { total: number };
  requests: { data: ModulePurchase[]; total: number };
  pending_count: number;
};

export async function getManagedModules({ page, perPage, query, signal }: ListPageRequest) {
  const data = await apiGet<CatalogResponse>(path, {
    signal,
    query: {
      modules_page: page,
      modules_per_page: perPage,
      modules_sort: query?.list_sort,
      modules_filters: query?.list_filters,
      modules_join: query?.list_join,
      per_page: 1
    }
  });
  return { data: data.modules, total: data.modules_meta.total };
}

export async function getModuleRequests({ page, perPage, query, signal }: ListPageRequest) {
  const data = await apiGet<CatalogResponse>(path, {
    signal,
    query: { ...query, page, per_page: perPage, modules_per_page: 1 }
  });
  return { ...data.requests, pendingCount: data.pending_count };
}

export function getModulePrice(key: string, signal: AbortSignal) {
  return apiGet<{ product: Partial<ModulePriceInput> }>(`${path}/${encodeURIComponent(key)}`, {
    signal
  });
}

export function saveModulePrice(key: string, input: ModulePriceInput) {
  return apiPut(`${path}/${encodeURIComponent(key)}`, input);
}

export function setModuleActivation(key: string, active: boolean, reason: string) {
  return apiPut(`${path}/${encodeURIComponent(key)}/activation`, {
    is_active: active ? 1 : 0,
    reason
  });
}

export function reviewModuleRequest(id: number, input: RequestReviewInput) {
  return apiPut(`${path}/requests/${id}`, input);
}
