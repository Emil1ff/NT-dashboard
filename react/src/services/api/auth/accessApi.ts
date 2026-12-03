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
  super_admin: boolean;
  seller: boolean;
  warehouse_user: boolean;
  navigation: Record<NavigationAccessKey, boolean>;
  permissions: Record<RequestedPermissionKey, boolean>;
}

let pendingSessionAccess: Promise<SessionAccess> | null = null;
let pendingSessionKey: string | null = null;
let cachedSessionAccess: { sessionKey: string; value: SessionAccess } | null = null;

export function getSessionAccess(force = false): Promise<SessionAccess> {
  const sessionKey = getPosSessionFingerprint();
  if (!force && cachedSessionAccess?.sessionKey === sessionKey) {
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
