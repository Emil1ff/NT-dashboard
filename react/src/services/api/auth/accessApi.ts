import { apiPost } from '@services/api/core/apiClient';
import {
  navigationAccessKeys,
  requestedPermissionKeys,
  type NavigationAccessKey,
  type RequestedPermissionKey
} from '@core/access/accessConfig';

export interface SessionAccess {
  branch_id: number | null;
  super_admin: boolean;
  seller: boolean;
  warehouse_user: boolean;
  navigation: Record<NavigationAccessKey, boolean>;
  permissions: Record<RequestedPermissionKey, boolean>;
}

let pendingSessionAccess: Promise<SessionAccess> | null = null;

export function getSessionAccess(): Promise<SessionAccess> {
  if (pendingSessionAccess) return pendingSessionAccess;

  const request = apiPost<SessionAccess>('api/v100/admin/session/access', {
    navigation: navigationAccessKeys,
    permissions: requestedPermissionKeys
  });
  pendingSessionAccess = request;
  void request.then(
    () => {
      if (pendingSessionAccess === request) pendingSessionAccess = null;
    },
    () => {
      if (pendingSessionAccess === request) pendingSessionAccess = null;
    }
  );
  return request;
}
