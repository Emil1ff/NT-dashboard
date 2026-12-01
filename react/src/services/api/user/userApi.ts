import { z } from 'zod';
import { fakeUsers } from './userMock';
import type {
  UpdateUserPayload,
  UserFilters,
  UserMutationPayload,
  UserResponse,
  UsersResponse
} from './userTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, relationName, status, text, type PosRecord } from '@services/api/pos/posPayload';

function posUser(item: PosRecord): import('./userTypes').User {
  const name = text(item.name).trim();
  const [firstName, ...lastName] = name.split(/\s+/);
  const ownRoles = Array.isArray(item.own_roles) ? item.own_roles : [];
  return {
    id: id(item.id), first_name: text(item.first_name, firstName ?? ''),
    last_name: text(item.last_name, lastName.join(' ')), email: text(item.email),
    phone: text(item.phone), status: status(item.status),
    role: relationName(ownRoles[0]) || text(item.role), avatarUrl: text(item.avatar_url ?? item.avatar),
    store: relationName(item.store), created_at: text(item.created_at), updated_at: text(item.updated_at)
  };
}

async function userBody(values: UserMutationPayload): Promise<Record<string, unknown>> {
  const roles = await posCollection('api/v100/admin/roles');
  const chosen = roles.find((item) => id(item.id) === Number(values.role)
    || text(item.name).toLocaleLowerCase() === values.role.toLocaleLowerCase());
  if (!chosen) throw new Error(`POS role was not found: ${values.role}`);
  const body: Record<string, unknown> = {
    name: `${values.first_name} ${values.last_name}`.trim(), email: values.email,
    phone: values.phone || null, role: id(chosen.id), status: values.status
  };
  if (values.password) {
    body.password = values.password;
    body.password_confirmation = values.password;
  }
  return body;
}

/** User transport layer. Redux state and request lifecycles belong to userSlice. */
export async function getUsers(filters: UserFilters): Promise<UsersResponse> {
  if (isPosConfigured()) {
    const all = (await posCollection('api/v100/admin/users')).map(posUser);
    const filtered = all.filter((item) =>
      (!filters.search || `${item.first_name} ${item.last_name} ${item.email}`.toLocaleLowerCase().includes(filters.search.toLocaleLowerCase()))
      && (!filters.roles || item.role === filters.roles));
    const limit = filters.limit ?? 10;
    const offset = Math.max(0, (filters.page ?? 1) - 1) * limit;
    return { success: true, message: 'Users loaded', time: new Date().toISOString(),
      total_users: filtered.length, offset, limit, users: filtered.slice(offset, offset + limit) };
  }
  return fakeUsers.getUsers(filters);
}

export async function createUser(values: UserMutationPayload): Promise<UserResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>('api/v100/admin/users', {
      method: 'POST', body: JSON.stringify(await userBody(values))
    });
    return { success: true, message: 'User created', user: posUser(item) };
  }
  z.object({
    first_name: z.string().trim().min(1),
    email: z.string().email(),
    role: z.string().min(1),
    password: z.string().min(6)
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
    const item = await posRequest<PosRecord>(`api/v100/admin/users/${id}`, {
      method: 'PUT', body: JSON.stringify(await userBody(values))
    });
    return { success: true, message: 'User updated', user: posUser(item) };
  }
  z.object({
    first_name: z.string().trim().min(1),
    email: z.string().trim().email(),
    role: z.string().min(1),
    password: z.string().min(6).optional()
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
