'use server';

import { getDemoUser, loginDemo, logoutDemo } from './authMock';
import type { AuthResponse, LoginPayload, UserProfile } from './authTypes';

const apiBaseUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!apiBaseUrl) {
    throw new Error('API_URL is not configured');
  }

  const response = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...init?.headers
    }
  });

  if (!response.ok) {
    throw new Error(`Auth request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  if (process.env.AUTH_MODE !== 'api') return loginDemo(payload);
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function logout(): Promise<void> {
  if (process.env.AUTH_MODE !== 'api') return logoutDemo();
  await request<void>('/auth/logout', { method: 'POST' });
}

export async function getCurrentUser(): Promise<UserProfile> {
  if (process.env.AUTH_MODE !== 'api') return getDemoUser();
  return request<UserProfile>('/auth/me');
}
