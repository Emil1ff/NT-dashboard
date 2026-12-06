import { apiPost } from '@services/api/core/apiClient';
import {
  navigationAccessKeys,
  requestedPermissionKeys,
  type NavigationAccessKey,
  type RequestedPermissionKey
} from '@core/access/accessConfig';
import { getPosSessionFingerprint } from '@services/api/pos/posClient';

export interface SessionAccess {
  branch_id: number | null;
  refresh_at?: number;
  super_admin?: true;
  seller?: true;
  warehouse_user?: true;
  navigation: Partial<Record<NavigationAccessKey, true>>;
  permissions: Partial<Record<RequestedPermissionKey, true>>;
}

let pendingSessionAccess: Promise<SessionAccess> | null = null;
let pendingSessionKey: string | null = null;
let cachedSessionAccess: { sessionKey: string; value: SessionAccess } | null = null;

export function isSessionAccessFresh(access: SessionAccess): boolean {
  return access.refresh_at === undefined || access.refresh_at * 1000 > Date.now();
}

export function getSessionAccess(force = false): Promise<SessionAccess> {
  const sessionKey = getPosSessionFingerprint();
  if (
    !force && cachedSessionAccess?.sessionKey === sessionKey &&
    isSessionAccessFresh(cachedSessionAccess.value)
  ) {
    return Promise.resolve(cachedSessionAccess.value);
  }
  if (!force && pendingSessionAccess && pendingSessionKey === sessionKey)
    return pendingSessionAccess;

  const request = apiPost<SessionAccess>('api/v100/admin/session/access', {
    navigation: navigationAccessKeys,
    permissions: requestedPermissionKeys
  });
  pendingSessionAccess = request;
  pendingSessionKey = sessionKey;
  void request.then(
    (value) => {
      if (pendingSessionAccess !== request) return;
      cachedSessionAccess = { sessionKey, value };
      pendingSessionAccess = null;
      pendingSessionKey = null;
    },
    () => {
      if (pendingSessionAccess !== request) return;
      pendingSessionAccess = null;
      pendingSessionKey = null;
    }
  );
  return request;
}

export function clearSessionAccessCache(): void {
  pendingSessionAccess = null;
  pendingSessionKey = null;
  cachedSessionAccess = null;
}
