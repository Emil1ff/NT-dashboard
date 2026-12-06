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

export function AccessProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [access, setAccess] = useState<SessionAccess | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force: boolean) => {
    setLoading(true);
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

  const reload = useCallback(() => load(true), [load]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Hydrate branch-scoped access from the API after the branch gate resolves.
    void load(false);
  }, [load]);

  useEffect(() => {
    if (loading || !access?.refresh_at) return;

    const lifetime = new AbortController();
    async function refresh() {
      if (lifetime.signal.aborted) return;
      try {
        const next = await getSessionAccess(true);
        if (!lifetime.signal.aborted) setAccess(next);
      } catch {
        if (!lifetime.signal.aborted) window.setTimeout(refresh, 15_000);
      }
    }
    const timer = window.setTimeout(refresh, Math.max(1_000, access.refresh_at * 1_000 - Date.now()));
    return () => {
      lifetime.abort();
      window.clearTimeout(timer);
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
