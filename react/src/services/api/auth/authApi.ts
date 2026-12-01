import { getDemoUser, loginDemo, logoutDemo } from './authMock';
import type { AuthResponse, LoginPayload, UserProfile } from './authTypes';
import { clearPosSession, hasPosSession, isPosConfigured, posRequest, setPosSession } from '@services/api/pos/posClient';
import { id, rows, text } from '@services/api/pos/posPayload';

export interface PosBranch { id: number; name: string }

export async function getAvailableBranches(attempt = 0): Promise<PosBranch[]> {
  if (!isPosConfigured()) return [];
  return rows(await posRequest<unknown>('api/v100/admin/available-branches', { query: { attempt } }))
    .map((item) => ({ id: id(item.id), name: text(item.name) }));
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  if (isPosConfigured()) {
    const data = await posRequest<{ token: string; user: UserProfile }>('api/v100/admin/login', {
      method: 'POST', body: JSON.stringify(payload)
    });
    setPosSession(data.token);
    return { user: data.user, accessToken: data.token };
  }
  return loginDemo(payload);
}

export async function logout(): Promise<void> {
  if (isPosConfigured()) {
    try {
      if (hasPosSession()) await posRequest('api/v100/admin/logout', { method: 'POST' });
    } finally {
      clearPosSession();
    }
    return;
  }
  return logoutDemo();
}

export async function getCurrentUser(): Promise<UserProfile> {
  if (isPosConfigured()) {
    if (!hasPosSession()) throw new Error('No POS session');
    return posRequest<UserProfile>('api/v100/admin/login_user/details');
  }
  return getDemoUser();
}
