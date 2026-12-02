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

export function getSessionAccess(): Promise<SessionAccess> {
  return apiPost<SessionAccess>('api/v100/admin/session/access', {
    navigation: navigationAccessKeys,
    permissions: requestedPermissionKeys
  });
}
