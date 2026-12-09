import { apiPost } from '@services/api/core/apiClient';
import {
  navigationAccessKeys,
  requestedPermissionKeys,
  type NavigationAccessKey,
  type RequestedPermissionKey
} from '@core/access/accessConfig';
import { getPosSessionFingerprint, PosApiError } from '@services/api/pos/posClient';

export interface SessionAccess {
  branch_id: number | null;
  refresh_at?: number;
  super_admin?: true;
  seller?: true;
  warehouse_user?: true;
  navigation: Partial<Record<NavigationAccessKey, true>>;
  permissions: Partial<Record<RequestedPermissionKey, true>>;
}

const accessPath = 'api/v100/admin/session/access';
const permissionLimit = 800;
const legacyPermissionLimit = 400;
const navigationLimit = 200;
const permissionKeys = [...new Set(requestedPermissionKeys)];

function accessBatches(limit: number) {
  const count = Math.max(
    Math.ceil(permissionKeys.length / limit),
    Math.ceil(navigationAccessKeys.length / navigationLimit),
    1
  );
  return Array.from({ length: count }, (_, index) => ({
    navigation: navigationAccessKeys.slice(index * navigationLimit, (index + 1) * navigationLimit),
    permissions: permissionKeys.slice(index * limit, (index + 1) * limit)
  }));
}

let requestLimit = permissionLimit;

export async function fetchSessionAccess<T>(
  loadFirstBatch: (batch: ReturnType<typeof accessBatches>[number]) => Promise<T>,
  getAccess: (response: T) => SessionAccess
): Promise<{ response: T; access: SessionAccess }> {
  const limit = requestLimit;
  try {
    return await loadAccessBatches(limit, loadFirstBatch, getAccess);
  } catch (error) {
    if (
      limit === legacyPermissionLimit ||
      permissionKeys.length <= legacyPermissionLimit ||
      !(error instanceof PosApiError) ||
      error.statusCode !== 422
    ) throw error;

    // An older API may still enforce the previous request size during rollout.
    requestLimit = legacyPermissionLimit;
    return loadAccessBatches(requestLimit, loadFirstBatch, getAccess);
  }
}

async function loadAccessBatches<T>(
  limit: number,
  loadFirstBatch: (batch: ReturnType<typeof accessBatches>[number]) => Promise<T>,
  getAccess: (response: T) => SessionAccess
): Promise<{ response: T; access: SessionAccess }> {
  const [firstBatch, ...additionalBatches] = accessBatches(limit);
  const [response, ...additionalAccess] = await Promise.all([
    loadFirstBatch(firstBatch),
    ...additionalBatches.map((batch) => apiPost<SessionAccess>(accessPath, batch))
  ] as const);
  const firstAccess = getAccess(response);
  if (!additionalAccess.length) return { response, access: firstAccess };

  const access: SessionAccess = {
    ...firstAccess,
    navigation: { ...firstAccess.navigation },
    permissions: { ...firstAccess.permissions }
  };
  for (const slice of additionalAccess) {
    if (slice.branch_id !== firstAccess.branch_id)
      throw new Error('Session access changed while loading');

    Object.assign(access.navigation, slice.navigation);
    Object.assign(access.permissions, slice.permissions);
    if (slice.refresh_at !== undefined) {
      access.refresh_at = Math.min(access.refresh_at ?? slice.refresh_at, slice.refresh_at);
    }
  }
  return { response, access };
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
    !force &&
    cachedSessionAccess?.sessionKey === sessionKey &&
    isSessionAccessFresh(cachedSessionAccess.value)
  ) {
    return Promise.resolve(cachedSessionAccess.value);
  }
  if (!force && pendingSessionAccess && pendingSessionKey === sessionKey)
    return pendingSessionAccess;

  const request = fetchSessionAccess(
    (batch) => apiPost<SessionAccess>(accessPath, batch),
    (response) => response
  ).then(({ access }) => access);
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
