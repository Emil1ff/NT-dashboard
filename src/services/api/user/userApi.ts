'use server';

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
  return fakeUsers.createUser(values);
}

export async function updateUser({ id, values }: UpdateUserPayload): Promise<UserResponse> {
  return fakeUsers.updateUser(id, values);
}

export async function deleteUser(id: number): Promise<UserResponse> {
  return fakeUsers.deleteUser(id);
}
