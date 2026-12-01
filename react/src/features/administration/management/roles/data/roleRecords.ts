import {
  deleteManagementRole,
  getManagementRoles,
  saveManagementRole
} from '@services/api/management/managementApi';

export interface RoleRecord {
  id: string;
  [key: string]: string;
}

export async function loadRoleRecords(): Promise<RoleRecord[]> {
  return getManagementRoles();
}

export async function saveRoleRecord(role: Omit<RoleRecord, 'id'>, roleId?: string): Promise<void> {
  await saveManagementRole(role.name, roleId);
}

export async function removeRoleRecord(roleId: string): Promise<void> {
  await deleteManagementRole(roleId);
}
