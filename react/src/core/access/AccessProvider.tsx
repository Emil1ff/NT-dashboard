'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import { getSessionAccess, type SessionAccess } from '@services/api/auth/accessApi';
import { getSessionBootstrap } from '@services/api/auth/sessionWarmup';
import { POS_ACCESS_DENIED_EVENT, PosApiError } from '@services/api/pos/posClient';
import type { NavigationAccessKey, RequestedPermissionKey } from './accessConfig';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { useI18n } from '@core/i18n/I18nProvider';
import { Spinner } from '@shared/components/ui/Spinner';

interface AccessContextValue {
  access: SessionAccess;
  canNavigate: (key: NavigationAccessKey) => boolean;
  can: (permission: RequestedPermissionKey) => boolean;
  reload: () => Promise<void>;
}

const AccessContext = createContext<AccessContextValue | null>(null);
const permissionChangeKey = 'pos:permissions-changed';

export function AccessProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [access, setAccess] = useState<SessionAccess | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force: boolean) => {
    if (!force) setLoading(true);
    setError('');
    try {
      const next = force
        ? await getSessionAccess(true)
        : await getSessionBootstrap().then(
            ({ access }) => access,
            () => getSessionAccess()
          );
      setAccess(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  const reload = useCallback(async () => {
    localStorage.setItem(permissionChangeKey, String(Date.now()));
    await load(true);
  }, [load]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Hydrate branch-scoped access from the API after the branch gate resolves.
    void load(false);
  }, [load]);

  useEffect(() => {
    if (loading || !access) return;

    const lifetime = new AbortController();
    const refreshState = { inFlight: false, retryTimer: undefined as number | undefined };
    async function refresh() {
      if (lifetime.signal.aborted || refreshState.inFlight) return;
      refreshState.inFlight = true;
      window.clearTimeout(refreshState.retryTimer);
      try {
        const next = await getSessionAccess(true);
        if (!lifetime.signal.aborted) setAccess(next);
      } catch (reason) {
        if (lifetime.signal.aborted) return;
        if (reason instanceof PosApiError && [401, 403].includes(reason.statusCode)) {
          setAccess(null);
          setError(reason.message);
          return;
        }
        refreshState.retryTimer = window.setTimeout(refresh, 15_000);
      } finally {
        refreshState.inFlight = false;
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === permissionChangeKey) void refresh();
    }
    const timer = window.setTimeout(
      refresh,
      Math.max(
        1_000,
        Math.min(30_000, access.refresh_at ? access.refresh_at * 1_000 - Date.now() : 30_000)
      )
    );
    window.addEventListener('storage', onStorage, { signal: lifetime.signal });
    window.addEventListener('focus', refresh, { signal: lifetime.signal });
    window.addEventListener(POS_ACCESS_DENIED_EVENT, refresh, { signal: lifetime.signal });
    return () => {
      lifetime.abort();
      window.clearTimeout(timer);
      window.clearTimeout(refreshState.retryTimer);
    };
  }, [access, loading]);

  const value = useMemo<AccessContextValue | null>(
    () =>
      access
        ? {
            access,
            canNavigate: (key) => access.navigation[key] === true,
            can: (permission) => access.permissions[permission] === true,
            reload
          }
        : null,
    [access, reload]
  );

  if (loading) {
    return (
      <div className='grid min-h-svh place-items-center bg-background' role='status'>
        <Spinner className='size-6' />
        <span className='sr-only'>{t('table.loading')}</span>
      </div>
    );
  }

  if (error || !value) {
    return (
      <div className='grid min-h-svh place-items-center bg-background p-6'>
        <Card className='w-full max-w-lg'>
          <CardHeader>
            <CardTitle>{t('common.error')}</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-4'>
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
            <Button onClick={() => void reload()}>{t('common.tryAgain')}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess(): AccessContextValue {
  const context = useContext(AccessContext);
  if (!context) throw new Error('useAccess must be used inside AccessProvider');
  return context;
}
