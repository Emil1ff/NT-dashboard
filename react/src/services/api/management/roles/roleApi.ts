import { apiDelete, apiPost, apiUpdate } from '@services/api/core/apiClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { id, text, type PosRecord } from '@services/api/pos/posPayload';
import type { ManagementRecord } from '../managementTypes';

const endpoint = 'api/v100/admin/roles';

export async function getManagementRolePage(options?: PosPageOptions) {
  const page = await posPage(endpoint, options);
  return {
    total: page.total,
    records: page.items.flatMap((item): ManagementRecord[] => {
      const roleId = id(item.id);
      return roleId > 0 ? [{ id: String(roleId), name: text(item.name ?? item.display_name) }] : [];
    })
  };
}

export async function getManagementRoles(): Promise<ManagementRecord[]> {
  return (await getManagementRolePage({ perPage: 100 })).records;
}

export async function saveManagementRole(name: string, roleId?: string): Promise<void> {
  const body = { name: name.trim() };
  if (roleId) await apiUpdate<PosRecord>(`${endpoint}/${roleId}`, body);
  else await apiPost<PosRecord>(endpoint, body);
}

export async function deleteManagementRole(roleId: string): Promise<void> {
  await apiDelete(`${endpoint}/${roleId}`);
}
