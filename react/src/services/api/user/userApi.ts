import type { LookupPageLoader } from '@shared/lib/lookupPage';
import type { ApiQuery } from '@services/api/core/apiClient';
import type {
  UpdateUserPayload,
  UserBranchAssignmentContext,
  UserFilters,
  UserMutationPayload,
  UserResponse,
  UsersResponse
} from './userTypes';
import { getPosBranch, posRequest } from '@services/api/pos/posClient';
import { nameLookupQuery, posCollection, posPage } from '@services/api/pos/posCollection';
import {
  id,
  number,
  record,
  relationName,
  rows,
  status,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

type User = import('./userTypes').User;

function has(item: PosRecord, key: string): boolean {
  return Object.hasOwn(item, key);
}

function posUser(item: PosRecord, fallback?: User): User {
  const name = has(item, 'name')
    ? text(item.name).trim()
    : `${fallback?.first_name ?? ''} ${fallback?.last_name ?? ''}`.trim();
  const [firstName, ...lastName] = name.split(/\s+/);
  const ownRoles = Array.isArray(item.own_roles) ? item.own_roles : undefined;
  const ownStores = Array.isArray(item.stores) ? item.stores : undefined;
  const ownWarehouses = Array.isArray(item.warehouses) ? item.warehouses : undefined;
  const ownRole = record(ownRoles?.[0]);
  const abilities = record(item.abilities);
  const hasTiers = has(item, 'tiers') || has(item, 'bonus_tiers');
  const tiers = hasTiers
    ? rows(item.tiers ?? item.bonus_tiers).map((tier) => ({
        from: number(tier.min ?? tier.from),
        percent: number(tier.percent)
      }))
    : fallback?.bonusTiers;

  return {
    id: id(item.id) || fallback?.id || 0,
    abilities: has(item, 'abilities')
      ? {
          ...(abilities.view === true ? { view: true } : {}),
          ...(abilities.update === true ? { update: true } : {}),
          ...(abilities.delete === true ? { delete: true } : {})
        }
      : fallback?.abilities,
    roleId: ownRoles ? id(ownRole.id) : fallback?.roleId,
    branchIds: Array.isArray(item.branch_ids)
      ? item.branch_ids.map((branchId) => id(branchId)).filter((branchId) => branchId > 0)
      : fallback?.branchIds,
    storeIds: ownStores
      ? ownStores.map((store) => id(record(store).id)).filter((storeId) => storeId > 0)
      : fallback?.storeIds,
    warehouseIds: ownWarehouses
      ? ownWarehouses
          .map((warehouse) => id(record(warehouse).id))
          .filter((warehouseId) => warehouseId > 0)
      : fallback?.warehouseIds,
    first_name: has(item, 'first_name')
      ? text(item.first_name)
      : firstName || fallback?.first_name || '',
    last_name: has(item, 'last_name')
      ? text(item.last_name)
      : lastName.join(' ') || fallback?.last_name || '',
    email: has(item, 'email') ? text(item.email) : fallback?.email || '',
    phone: has(item, 'phone') ? text(item.phone) : fallback?.phone || '',
    status: has(item, 'status') ? status(item.status) : fallback?.status || 'active',
    role: ownRoles
      ? relationName(ownRoles[0])
      : has(item, 'role')
        ? text(item.role)
        : fallback?.role || '',
    avatarUrl:
      has(item, 'avatar_url') || has(item, 'avatar')
        ? text(item.avatar_url ?? item.avatar)
        : fallback?.avatarUrl,
    store: ownStores
      ? ownStores.map(relationName).filter(Boolean).join(', ')
      : ownWarehouses
        ? ownWarehouses.map(relationName).filter(Boolean).join(', ')
        : has(item, 'store')
          ? relationName(item.store)
          : fallback?.store,
    bonusMethod: has(item, 'bonus_method')
      ? number(item.bonus_method, 1) === 2
        ? 'tiered'
        : 'fixed'
      : fallback?.bonusMethod,
    bonusPercent:
      has(item, 'bonus_percent') || has(item, 'bonus_percent_tier_base')
        ? number(item.bonus_percent ?? item.bonus_percent_tier_base)
        : fallback?.bonusPercent,
    bonusTiers: tiers,
    created_at: has(item, 'created_at') ? text(item.created_at) : fallback?.created_at || '',
    updated_at: has(item, 'updated_at') ? text(item.updated_at) : fallback?.updated_at || ''
  };
}

function normalizedRole(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('az')
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .replaceAll('ı', 'i')
    .replaceAll('ə', 'e')
    .replaceAll('ş', 's')
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g');
}

function userRoleKind(value: string): 'manager' | 'seller' | 'warehouse' | 'other' {
  const role = normalizedRole(value);
  if (role === 'manager' || role.includes('menecer')) return 'manager';
  if (role.includes('satici') || role.includes('seller')) return 'seller';
  if (role.includes('anbar') || role.includes('warehouse')) return 'warehouse';
  return 'other';
}

async function userBody(
  values: UserMutationPayload,
  existing?: import('./userTypes').User
): Promise<Record<string, unknown>> {
  const roleNameUnchanged = existing && existing.roleId && existing.role === values.role;
  const roleNameFilter = /^\d+$/.test(values.role) ? undefined : nameLookupQuery(values.role, 'eq');
  const chosen = roleNameUnchanged
    ? { id: existing.roleId, name: existing.role }
    : roleNameFilter
      ? (await posPage('api/v100/admin/roles', { perPage: 10, query: roleNameFilter })).items.find(
          (item) => text(item.name).toLocaleLowerCase() === values.role.toLocaleLowerCase()
        )
      : await posRequest<PosRecord>(`api/v100/admin/roles/${Number(values.role)}`);
  if (!chosen) throw new Error(`POS role was not found: ${values.role}`);
  const body: Record<string, unknown> = {
    name: `${values.first_name} ${values.last_name}`.trim(),
    email: values.email,
    phone: values.phone || null,
    role: id(chosen.id),
    status: values.status,
    bonus_method: values.bonusMethod === 'tiered' ? 2 : 1,
    bonus_percent: values.bonusMethod === 'fixed' ? (values.bonusPercent ?? 0) : null,
    bonus_percent_tier_base: values.bonusMethod === 'tiered' ? 0 : null,
    tiers:
      values.bonusMethod === 'tiered'
        ? (values.bonusTiers ?? []).map((tier, index, tiers) => ({
            min: tier.from,
            max: tiers[index + 1]?.from ?? null,
            percent: tier.percent
          }))
        : []
  };
  const roleName = text(chosen.name);
  const chosenRoleId = id(chosen.id);
  const roleChanged = !existing || !sameRole(existing, chosenRoleId, roleName);
  if (roleChanged) {
    const branchId = Number(getPosBranch());
    const roleKind = userRoleKind(roleName);
    const needsStore = roleKind === 'manager' || roleKind === 'seller';
    const needsWarehouse = roleKind === 'seller' || roleKind === 'warehouse';
    body.store_ids = [];
    body.warehouses = [];
    if (needsStore) {
      if (!Number.isInteger(branchId) || branchId <= 0)
        throw new Error(`Select a POS branch before assigning the ${roleName} role`);
      body.store_ids = [branchId];
    }
    if (needsWarehouse) {
      const warehouses = await posCollection('api/v100/admin/warehouses');
      const warehouse =
        warehouses.find(
          (item) => item.is_default === true || item.is_default === 1 || item.is_default === '1'
        ) ?? warehouses[0];
      if (!warehouse) throw new Error(`No POS warehouse is available for the ${roleName} role`);
      body.warehouses = [id(warehouse.id)];
    }
  }
  if (values.avatarUrl?.startsWith('data:image/')) body.avatar = values.avatarUrl;
  if (values.password) {
    body.password = values.password;
    body.password_confirmation = values.password;
  }
  return body;
}

function sameRole(
  existing: import('./userTypes').User,
  chosenRoleId: number,
  roleName: string
): boolean {
  if (existing.roleId) return existing.roleId === chosenRoleId;
  if (existing.role.trim()) return normalizedRole(existing.role) === normalizedRole(roleName);
  const roleKind = userRoleKind(roleName);
  if (roleKind === 'seller')
    return Boolean(existing.storeIds?.length) && Boolean(existing.warehouseIds?.length);
  if (roleKind === 'manager') return Boolean(existing.storeIds?.length);
  if (roleKind === 'warehouse') return Boolean(existing.warehouseIds?.length);
  return false;
}

/** User transport layer. Redux state and request lifecycles belong to userSlice. */
export async function getUsers(
  filters: UserFilters,
  signal?: AbortSignal,
  tableQuery?: ApiQuery
): Promise<UsersResponse> {
  const limit = filters.limit ?? 10;
  const response = await posPage('api/v100/admin/users', {
    page: filters.page ?? 1,
    perPage: limit,
    signal,
    query: {
      ...tableQuery,
      search: filters.search,
      roles: filters.roles?.join(','),
      status: filters.status,
      sort: filters.sort,
      list_sort:
        tableQuery?.list_sort ?? (filters.sorting ? JSON.stringify(filters.sorting) : undefined)
    }
  });
  return {
    success: true,
    message: 'Users loaded',
    time: new Date().toISOString(),
    total_users: response.total,
    offset: Math.max(0, response.page - 1) * response.perPage,
    limit: response.perPage,
    users: response.items.map((item) => posUser(item))
  };
}

export async function getUser(id: number, fallback?: User): Promise<UserResponse> {
  const item = await posRequest<PosRecord>(`api/v100/admin/users/${id}`);
  return { success: true, message: 'User loaded', user: posUser(item, fallback) };
}

export const loadUserRolePage: LookupPageLoader = async ({ page, search, signal }) => {
  const result = await posPage('api/v100/admin/roles', {
    page,
    signal,
    query: nameLookupQuery(search)
  });
  return {
    options: result.items.flatMap((role) => {
      const name = text(role.name).trim();
      return name ? [{ value: name, label: name }] : [];
    }),
    lastPage: result.lastPage
  };
};

export async function getUserRoleOptions(): Promise<Array<{ value: string; label: string }>> {
  const roles = await posCollection('api/v100/admin/roles');
  return roles.flatMap((role) => {
    const name = text(role.name).trim();
    return name ? [{ value: name, label: name }] : [];
  });
}

export async function getUserBranchAssignmentContext(): Promise<UserBranchAssignmentContext> {
  const payload = record(await posRequest<unknown>('api/v100/admin/permission-management/context'));
  const capabilities = record(payload.capabilities);
  const selectedBranchId = id(payload.selected_branch_id);

  return {
    canManage: capabilities.admin_permissions === true || capabilities.admin_permissions === 1,
    branches: rows(payload.branches)
      .map((branch) => ({
        id: id(branch.id),
        name: text(branch.name).trim(),
        code: text(branch.code).trim()
      }))
      .filter((branch) => branch.id > 0 && branch.name !== ''),
    selectedBranchId: selectedBranchId > 0 ? selectedBranchId : null
  };
}

export async function getUserBranchIds(userId: number): Promise<number[]> {
  const payload = record(await posRequest<unknown>(`api/v100/admin/users/${userId}/branches`));
  return Array.isArray(payload.branch_ids)
    ? payload.branch_ids.map((branchId) => id(branchId)).filter((branchId) => branchId > 0)
    : [];
}

export async function updateUserBranchIds(userId: number, branchIds: number[]): Promise<number[]> {
  const payload = record(
    await posRequest<unknown>(`api/v100/admin/users/${userId}/branches`, {
      method: 'PUT',
      body: JSON.stringify({ branch_ids: branchIds })
    })
  );
  return Array.isArray(payload.branch_ids)
    ? payload.branch_ids.map((branchId) => id(branchId)).filter((branchId) => branchId > 0)
    : branchIds;
}

export async function createUser(values: UserMutationPayload): Promise<UserResponse> {
  const item = await posRequest<PosRecord>('api/v100/admin/users', {
    method: 'POST',
    body: JSON.stringify(await userBody(values))
  });
  const user = posUser(item);
  const branchIds =
    values.branchIds === undefined
      ? user.branchIds
      : await updateUserBranchIds(user.id, values.branchIds);
  return { success: true, message: 'User created', user: { ...user, branchIds } };
}

export async function updateUser({ id, values }: UpdateUserPayload): Promise<UserResponse> {
  const existing = posUser(await posRequest<PosRecord>(`api/v100/admin/users/${id}`));
  const item = await posRequest<PosRecord>(`api/v100/admin/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(await userBody(values, existing))
  });
  const user = posUser(item, existing);
  const branchIds =
    values.branchIds === undefined
      ? user.branchIds
      : await updateUserBranchIds(user.id, values.branchIds);
  return { success: true, message: 'User updated', user: { ...user, branchIds } };
}

export async function deleteUser(id: number): Promise<UserResponse> {
  await posRequest(`api/v100/admin/users/${id}`, { method: 'DELETE' });
  return { success: true, message: 'User deleted' };
}
