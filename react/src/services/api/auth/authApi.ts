import type { AuthResponse, LoginPayload, UserProfile } from './authTypes';
import {
  clearPosSession,
  hasPosSession,
  posRequest,
  setPosSession
} from '@services/api/pos/posClient';
import { id, rows, text } from '@services/api/pos/posPayload';

export interface PosBranch {
  id: number;
  name: string;
  code: string;
}

export async function getAvailableBranches(attempt = 0): Promise<PosBranch[]> {
  return rows(
    await posRequest<unknown>('api/v100/admin/available-branches', { query: { attempt } })
  ).map((item) => ({ id: id(item.id), name: text(item.name), code: text(item.code) }));
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const data = await posRequest<{ token: string; user: UserProfile }>('api/v100/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  setPosSession(data.token);
  return { user: data.user, accessToken: data.token };
}

export async function logout(): Promise<void> {
  try {
    if (hasPosSession()) await posRequest('api/v100/admin/logout', { method: 'POST' });
  } finally {
    clearPosSession();
  }
}

export async function getCurrentUser(): Promise<UserProfile> {
  if (!hasPosSession()) throw new Error('No POS session');
  return posRequest<UserProfile>('api/v100/admin/login_user/details');
}
