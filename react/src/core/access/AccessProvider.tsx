'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
const defaultRefreshInterval = 300_000;
const retryInterval = 15_000;

export function AccessProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [access, setAccess] = useState<SessionAccess | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const lastDenialRefresh = useRef(0);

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
    const refreshState = {
      at: access.refresh_at ? access.refresh_at * 1_000 : Date.now() + defaultRefreshInterval,
      timer: undefined as number | undefined,
      inFlight: false,
      invalidated: false
    };

    function scheduleRefresh() {
      window.clearTimeout(refreshState.timer);
      if (lifetime.signal.aborted || document.hidden || refreshState.inFlight) return;
      refreshState.timer = window.setTimeout(
        refresh,
        Math.max(1_000, refreshState.at - Date.now())
      );
    }

    async function refresh() {
      if (lifetime.signal.aborted || document.hidden || refreshState.inFlight) return;
      refreshState.inFlight = true;
      refreshState.invalidated = false;
      let retry = false;
      try {
        const next = await getSessionAccess(true);
        if (!lifetime.signal.aborted && !refreshState.invalidated) setAccess(next);
      } catch (reason) {
        if (lifetime.signal.aborted) return;
        if (reason instanceof PosApiError && [401, 403].includes(reason.statusCode)) {
          setAccess(null);
          setError(reason.message);
          return;
        }
        refreshState.at = Date.now() + retryInterval;
        retry = true;
      } finally {
        refreshState.inFlight = false;
        if (refreshState.invalidated || retry) scheduleRefresh();
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== permissionChangeKey) return;
      refreshState.invalidated = true;
      refreshState.at = Date.now();
      scheduleRefresh();
    }

    function onAccessDenied() {
      const now = Date.now();
      if (refreshState.inFlight || now - lastDenialRefresh.current < retryInterval) return;
      lastDenialRefresh.current = now;
      refreshState.at = now;
      scheduleRefresh();
    }

    scheduleRefresh();
    window.addEventListener('storage', onStorage, { signal: lifetime.signal });
    window.addEventListener('focus', scheduleRefresh, { signal: lifetime.signal });
    document.addEventListener('visibilitychange', scheduleRefresh, { signal: lifetime.signal });
    window.addEventListener(POS_ACCESS_DENIED_EVENT, onAccessDenied, { signal: lifetime.signal });
    return () => {
      lifetime.abort();
      window.clearTimeout(refreshState.timer);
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
