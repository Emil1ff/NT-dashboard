'use server';

import { getDemoUser, loginDemo, logoutDemo } from './authMock';
import type { AuthResponse, LoginPayload, UserProfile } from './authTypes';

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  return loginDemo(payload);
}

export async function logout(): Promise<void> {
  return logoutDemo();
}

export async function getCurrentUser(): Promise<UserProfile> {
  return getDemoUser();
}
