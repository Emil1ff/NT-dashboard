import { apiGet, apiPost } from '@services/api/core/apiClient';
import type { ListPageRequest } from '@shared/lib/listPageRequest';

const path = 'api/v100/admin/module-store';

export type ModuleRequestStatus =
  'pending' | 'contacted' | 'payment_confirmed' | 'approved' | 'rejected';
export interface ModuleStoreEntry {
  key: string;
  name: string;
  group: string | null;
  availability: string;
  status: ModuleRequestStatus | null;
  summary: string | null;
  price_label: string | null;
  period_label: string | null;
  is_sellable: boolean;
  can_request: boolean;
}

type ModuleDescriptionGroups = Record<string, { label: string }[]> | [];

interface ModuleStoreDetails {
  actions: ModuleDescriptionGroups;
  fields: ModuleDescriptionGroups;
}

export function getModuleStorePage({ page, perPage, query, signal }: ListPageRequest) {
  return apiGet<{ data: ModuleStoreEntry[]; meta: { total: number } }>(path, {
    query: { ...query, page, per_page: perPage },
    signal,
    preserveEnvelope: true
  });
}

export function getModuleStoreDetails(key: string, signal: AbortSignal) {
  return apiGet<ModuleStoreDetails>(`${path}/${encodeURIComponent(key)}`, { signal });
}

export function requestStoreModule(key: string, contactNote: string) {
  return apiPost(`${path}/${encodeURIComponent(key)}/purchase-request`, {
    contact_note: contactNote
  });
}
