'use server';

import { z } from 'zod';
import { fakeUsers } from './userMock';
import type {
  UpdateUserPayload,
  UserFilters,
  UserMutationPayload,
  UserResponse,
  UsersResponse
} from './userTypes';

/** User transport layer. Redux state and request lifecycles belong to userSlice. */
export async function getUsers(filters: UserFilters): Promise<UsersResponse> {
  return fakeUsers.getUsers(filters);
}

export async function createUser(values: UserMutationPayload): Promise<UserResponse> {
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
  return fakeUsers.deleteUser(id);
}
