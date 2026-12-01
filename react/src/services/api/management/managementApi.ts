import { posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import {
  id as posId,
  record as posRecord,
  relationName,
  status as posStatus,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';
import { createUser, deleteUser, getUsers, updateUser } from '@services/api/user/userApi';
import type { User, UserMutationPayload } from '@services/api/user/userTypes';

export interface ManagementRecord {
  id: string;
  [key: string]: string;
}

export interface ManagementOption {
  value: string;
  label: string;
}

export interface ManagementStoreOptions {
  managers: ManagementOption[];
  cashiers: ManagementOption[];
  warehouses: ManagementOption[];
}

export interface ManagementStoreData {
  records: ManagementRecord[];
  options: ManagementStoreOptions;
}

const sellerRole = 'Satıcı';

export async function getManagementRoles(): Promise<ManagementRecord[]> {
  return (await posCollection('api/v100/admin/roles'))
    .map((item): ManagementRecord | null => {
      const roleId = posId(item.id);
      return roleId > 0
        ? { id: String(roleId), name: text(item.name ?? item.display_name) }
        : null;
    })
    .filter((role): role is ManagementRecord => role !== null);
}

export async function saveManagementRole(name: string, roleId?: string): Promise<void> {
  await posRequest<PosRecord>(
    roleId ? `api/v100/admin/roles/${roleId}` : 'api/v100/admin/roles',
    { method: roleId ? 'PUT' : 'POST', body: JSON.stringify({ name: name.trim() }) }
  );
}

export async function deleteManagementRole(roleId: string): Promise<void> {
  await posRequest(`api/v100/admin/roles/${roleId}`, { method: 'DELETE' });
}

function relationValue(value: unknown, options: ManagementOption[]): string {
  const relationId = posId(posRecord(value).id ?? value);
  if (relationId > 0) return String(relationId);
  const name = relationName(value).trim().toLocaleLowerCase();
  return options.find((option) => option.label.trim().toLocaleLowerCase() === name)?.value ?? '';
}

function managementOption(item: PosRecord): ManagementOption | null {
  const optionId = posId(item.id);
  const label = text(item.name).trim();
  return optionId > 0 && label ? { value: String(optionId), label } : null;
}

function hasField(item: PosRecord, ...keys: string[]): boolean {
  return keys.some((key) => Object.prototype.hasOwnProperty.call(item, key));
}

async function optionalCollection(path: string): Promise<PosRecord[]> {
  try {
    return await posCollection(path);
  } catch {
    return [];
  }
}

export async function getManagementStores(): Promise<ManagementStoreData> {
  const [stores, users, warehouses] = await Promise.all([
    posCollection('api/v100/admin/stores'),
    optionalCollection('api/v100/admin/users'),
    optionalCollection('api/v100/admin/warehouses')
  ]);
  const userOptions = users
    .map(managementOption)
    .filter((option): option is ManagementOption => option !== null);
  const warehouseOptions = warehouses
    .map(managementOption)
    .filter((option): option is ManagementOption => option !== null);
  const options = { managers: userOptions, cashiers: userOptions, warehouses: warehouseOptions };
  const records = stores
    .map((item): ManagementRecord | null => {
      const storeId = posId(item.id);
      if (storeId <= 0) return null;
      const manager = relationValue(item.manager_user_id ?? item.manager, options.managers);
      const cashier = relationValue(item.cashier_user_id ?? item.cashier, options.cashiers);
      const warehouse = relationValue(
        item.default_warehouse_id ?? item.default_warehouse,
        options.warehouses
      );
      const managerVisible = hasField(item, 'manager_user_id', 'manager');
      const cashierVisible = hasField(item, 'cashier_user_id', 'cashier');
      const warehouseVisible = hasField(item, 'default_warehouse_id', 'default_warehouse');
      return {
        id: String(storeId),
        code: text(item.code),
        name: text(item.name),
        address: text(item.address, '—') || '—',
        phone: text(item.phone),
        manager,
        cashier,
        warehouse,
        preserveCode: hasField(item, 'code') ? '' : 'true',
        preserveAddress: hasField(item, 'address') ? '' : 'true',
        preservePhone: hasField(item, 'phone') ? '' : 'true',
        preserveManager:
          !managerVisible || (relationName(item.manager_user_id ?? item.manager) && !manager)
            ? 'true'
            : '',
        preserveCashier:
          !cashierVisible || (relationName(item.cashier_user_id ?? item.cashier) && !cashier)
            ? 'true'
            : '',
        preserveWarehouse:
          !warehouseVisible ||
          (relationName(item.default_warehouse_id ?? item.default_warehouse) && !warehouse)
            ? 'true'
            : '',
        preserveStatus: hasField(item, 'status') ? '' : 'true',
        preserveReturnCodeRequired: hasField(item, 'return_code_enabled') ? '' : 'true',
        status: posStatus(item.status),
        returnCodeRequired:
          item.return_code_enabled === true ||
          item.return_code_enabled === 1 ||
          item.return_code_enabled === '1'
            ? 'true'
            : 'false'
      };
    })
    .filter((store): store is ManagementRecord => store !== null);
  return { records, options };
}

function nullableId(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function saveManagementStore(
  store: Omit<ManagementRecord, 'id'>,
  storeId?: string
): Promise<void> {
  const body: Record<string, unknown> = { name: store.name.trim() };
  if (store.preserveCode !== 'true') body.code = store.code?.trim() || null;
  if (store.preserveAddress !== 'true')
    body.address = store.address && store.address !== '—' ? store.address.trim() : null;
  if (store.preservePhone !== 'true') body.phone = store.phone?.trim() || null;
  if (store.preserveStatus !== 'true') body.status = store.status === 'active';
  if (store.preserveReturnCodeRequired !== 'true')
    body.return_code_enabled = store.returnCodeRequired === 'true';
  if (store.manager || store.preserveManager !== 'true')
    body.manager_user_id = nullableId(store.manager);
  if (store.cashier || store.preserveCashier !== 'true')
    body.cashier_user_id = nullableId(store.cashier);
  if (store.warehouse || store.preserveWarehouse !== 'true')
    body.default_warehouse_id = nullableId(store.warehouse);
  if (store.returnCode) body.return_code = store.returnCode;
  if (store.currentPassword) body.current_password = store.currentPassword;

  await posRequest<PosRecord>(
    storeId ? `api/v100/admin/stores/${storeId}` : 'api/v100/admin/stores',
    { method: storeId ? 'PUT' : 'POST', body: JSON.stringify(body) }
  );
}

export async function deleteManagementStore(storeId: string): Promise<void> {
  await posRequest(`api/v100/admin/stores/${storeId}`, { method: 'DELETE' });
}

function salesRepresentative(user: User): ManagementRecord {
  const tiers = user.bonusTiers ?? [];
  return {
    id: String(user.id),
    name: `${user.first_name} ${user.last_name}`.trim(),
    email: user.email,
    phone: user.phone,
    status: user.status,
    bonusMethod: user.bonusMethod === 'tiered' ? 'staged' : 'flat',
    bonusPercent: `${user.bonusPercent ?? 0}%`,
    bonusStages:
      tiers.length > 0 ? tiers.map((tier) => `${tier.from}:${tier.percent}`).join(', ') : '—'
  };
}

export async function getManagementSalesRepresentatives(): Promise<ManagementRecord[]> {
  const response = await getUsers({ limit: 10_000, roles: sellerRole });
  if (!response.success) throw new Error(response.message);
  return response.users.map(salesRepresentative);
}

function splitName(name: string): [string, string] {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return [parts.shift() ?? '', parts.join(' ')];
}

function parseBonusStages(value: string): { from: number; percent: number }[] {
  if (!value.trim() || value.trim() === '—') return [];
  return value.split(',').map((stage) => {
    const [fromValue, percentValue] = stage.split(':').map((part) => part.trim());
    return { from: Number(fromValue), percent: Number(percentValue) };
  });
}

function salesRepresentativePayload(
  representative: Omit<ManagementRecord, 'id'>
): UserMutationPayload {
  const [firstName, lastName] = splitName(representative.name);
  const bonusMethod = representative.bonusMethod === 'staged' ? 'tiered' : 'fixed';
  return {
    first_name: firstName,
    last_name: lastName,
    email: representative.email.trim(),
    phone: representative.phone?.trim() ?? '',
    role: sellerRole,
    status: representative.status === 'inactive' ? 'inactive' : 'active',
    bonusMethod,
    bonusPercent: Number.parseFloat(representative.bonusPercent) || 0,
    bonusTiers:
      bonusMethod === 'tiered' ? parseBonusStages(representative.bonusStages ?? '') : [],
    ...(representative.password ? { password: representative.password } : {})
  };
}

export async function saveManagementSalesRepresentative(
  representative: Omit<ManagementRecord, 'id'>,
  representativeId?: string
): Promise<void> {
  const response = representativeId
    ? await updateUser({
        id: Number(representativeId),
        values: salesRepresentativePayload(representative)
      })
    : await createUser(salesRepresentativePayload(representative));
  if (!response.success) throw new Error(response.message);
}

export async function deleteManagementSalesRepresentative(
  representativeId: string
): Promise<void> {
  const response = await deleteUser(Number(representativeId));
  if (!response.success) throw new Error(response.message);
}
