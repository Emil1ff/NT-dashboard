import { z } from 'zod';
import { fakeUsers } from './userMock';
import type {
  UpdateUserPayload,
  UserFilters,
  UserMutationPayload,
  UserResponse,
  UsersResponse
} from './userTypes';
import { getPosBranch, isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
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

function posUser(item: PosRecord): import('./userTypes').User {
  const name = text(item.name).trim();
  const [firstName, ...lastName] = name.split(/\s+/);
  const ownRoles = Array.isArray(item.own_roles) ? item.own_roles : [];
  const ownStores = Array.isArray(item.stores) ? item.stores : [];
  const ownWarehouses = Array.isArray(item.warehouses) ? item.warehouses : [];
  const ownRole = record(ownRoles[0]);
  const tiers = rows(item.tiers ?? item.bonus_tiers).map((tier) => ({
    from: number(tier.min ?? tier.from),
    percent: number(tier.percent)
  }));
  return {
    id: id(item.id),
    roleId: id(ownRole.id),
    storeIds: ownStores.map((store) => id(record(store).id)).filter((storeId) => storeId > 0),
    warehouseIds: ownWarehouses
      .map((warehouse) => id(record(warehouse).id))
      .filter((warehouseId) => warehouseId > 0),
    first_name: text(item.first_name, firstName ?? ''),
    last_name: text(item.last_name, lastName.join(' ')),
    email: text(item.email),
    phone: text(item.phone),
    status: status(item.status),
    role: relationName(ownRoles[0]) || text(item.role),
    avatarUrl: text(item.avatar_url ?? item.avatar),
    store:
      ownStores.map(relationName).filter(Boolean).join(', ') ||
      ownWarehouses.map(relationName).filter(Boolean).join(', ') ||
      relationName(item.store),
    bonusMethod: number(item.bonus_method, 1) === 2 ? 'tiered' : 'fixed',
    bonusPercent: number(item.bonus_percent ?? item.bonus_percent_tier_base),
    bonusTiers: tiers,
    created_at: text(item.created_at),
    updated_at: text(item.updated_at)
  };
}

async function userBody(
  values: UserMutationPayload,
  existing?: import('./userTypes').User
): Promise<Record<string, unknown>> {
  const roles = await posCollection('api/v100/admin/roles');
  const chosen = roles.find(
    (item) =>
      id(item.id) === Number(values.role) ||
      text(item.name).toLocaleLowerCase() === values.role.toLocaleLowerCase()
  );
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
    const needsStore = roleName === 'Manager' || roleName === 'Satıcı';
    const needsWarehouse = roleName === 'Satıcı' || roleName === 'Anbar Useri';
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
  if (existing.role.trim())
    return existing.role.trim().toLocaleLowerCase() === roleName.trim().toLocaleLowerCase();
  if (roleName === 'Satıcı')
    return Boolean(existing.storeIds?.length) && Boolean(existing.warehouseIds?.length);
  if (roleName === 'Manager') return Boolean(existing.storeIds?.length);
  if (roleName === 'Anbar Useri') return Boolean(existing.warehouseIds?.length);
  return false;
}

/** User transport layer. Redux state and request lifecycles belong to userSlice. */
export async function getUsers(filters: UserFilters): Promise<UsersResponse> {
  if (isPosConfigured()) {
    const all = (await posCollection('api/v100/admin/users')).map(posUser);
    const filtered = all.filter(
      (item) =>
        (!filters.search ||
          `${item.first_name} ${item.last_name} ${item.email}`
            .toLocaleLowerCase()
            .includes(filters.search.toLocaleLowerCase())) &&
        (!filters.roles || item.role === filters.roles)
    );
    const limit = filters.limit ?? 10;
    const offset = Math.max(0, (filters.page ?? 1) - 1) * limit;
    return {
      success: true,
      message: 'Users loaded',
      time: new Date().toISOString(),
      total_users: filtered.length,
      offset,
      limit,
      users: filtered.slice(offset, offset + limit)
    };
  }
  return fakeUsers.getUsers(filters);
}

export async function createUser(values: UserMutationPayload): Promise<UserResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>('api/v100/admin/users', {
      method: 'POST',
      body: JSON.stringify(await userBody(values))
    });
    return { success: true, message: 'User created', user: posUser(item) };
  }
  z.object({
    first_name: z.string().trim().min(1),
    email: z.string().email(),
    role: z.string().min(1),
    password: z.string().min(8)
  }).parse(values);
  if (
    fakeUsers.records.some((user) => user.email.toLowerCase() === values.email.trim().toLowerCase())
  ) {
    return { success: false, message: 'Bu e-poçt artıq istifadə olunur' };
  }
  const { password: _password, ...profile } = values;
  return fakeUsers.createUser(profile);
}

export async function updateUser({ id, values }: UpdateUserPayload): Promise<UserResponse> {
  if (isPosConfigured()) {
    const existing = posUser(await posRequest<PosRecord>(`api/v100/admin/users/${id}`));
    const item = await posRequest<PosRecord>(`api/v100/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(await userBody(values, existing))
    });
    return { success: true, message: 'User updated', user: posUser(item) };
  }
  z.object({
    first_name: z.string().trim().min(1),
    email: z.string().trim().email(),
    role: z.string().min(1),
    password: z.string().min(8).optional()
  }).parse(values);
  if (
    fakeUsers.records.some(
      (user) => user.id !== id && user.email.toLowerCase() === values.email.trim().toLowerCase()
    )
  ) {
    return { success: false, message: 'Bu e-poçt artıq istifadə olunur' };
  }
  const { password: _password, ...profile } = values;
  return fakeUsers.updateUser(id, profile);
}

export async function deleteUser(id: number): Promise<UserResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/users/${id}`, { method: 'DELETE' });
    return { success: true, message: 'User deleted' };
  }
  return fakeUsers.deleteUser(id);
}
