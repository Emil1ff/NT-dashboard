import { apiPost } from '@services/api/core/apiClient';
import { getPosBranch, getPosSessionFingerprint, hasPosSession } from '@services/api/pos/posClient';
import { fetchSessionAccess, isSessionAccessFresh, type SessionAccess } from './accessApi';
import type { PosBranch } from './authApi';
import type { UserProfile } from './authTypes';

export interface SessionBootstrap {
  user: UserProfile;
  branches: PosBranch[];
  access: SessionAccess;
}

let cached: { key: string; value: SessionBootstrap } | null = null;
let pending: { key: string; request: Promise<SessionBootstrap> } | null = null;

export function getSessionBootstrap(force = false): Promise<SessionBootstrap> {
  if (!hasPosSession()) return Promise.reject(new Error('No POS session'));
  if (!getPosBranch()) return Promise.reject(new Error('No POS branch selected'));
  const key = getPosSessionFingerprint();
  if (!force && cached?.key === key && isSessionAccessFresh(cached.value.access)) {
    return Promise.resolve(cached.value);
  }
  if (!force && pending?.key === key) return pending.request;

  const request = fetchSessionAccess(
    (batch) => apiPost<SessionBootstrap>('api/v100/admin/session/bootstrap', batch),
    (response) => response.access
  ).then(({ response, access }) => ({ ...response, access }));
  pending = { key, request };
  void request.then(
    (value) => {
      if (pending?.request !== request) return;
      cached = { key, value };
      pending = null;
    },
    () => {
      if (pending?.request === request) pending = null;
    }
  );
  return request;
}

export function warmAuthenticatedSession(): Promise<void> {
  if (!hasPosSession()) return Promise.resolve();
  return getSessionBootstrap().then(
    () => undefined,
    () => undefined
  );
}
