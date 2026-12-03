'use client';

import { clearSession, setSession } from '@core/store/slices/authSlice';
import type { UserProfile } from '@services/api/auth/authTypes';
import { getCurrentUser } from '@services/api/auth/authApi';
import { getSessionBootstrap } from '@services/api/auth/sessionWarmup';
import { clearPosSession, hasPosSession } from '@services/api/pos/posClient';
import { Provider } from 'react-redux';
import { useEffect, useState, type ReactNode } from 'react';
import { makeStore, type AppStore } from '@core/store/store';
import { Spinner } from '@shared/components/ui/Spinner';

interface StoreProviderProps {
  children: ReactNode;
  initialUser?: UserProfile | null;
}

export function StoreProvider({ children, initialUser }: StoreProviderProps) {
  const [restoringSession, setRestoringSession] = useState(hasPosSession);
  const [store] = useState<AppStore>(() => {
    const instance = makeStore();
    const user = initialUser ?? null;
    instance.dispatch(user ? setSession(user) : clearSession());
    return instance;
  });

  useEffect(() => {
    if (!hasPosSession()) {
      store.dispatch(clearSession());
      return;
    }
    let active = true;
    getSessionBootstrap()
      .then(
        ({ user }) => user,
        () => getCurrentUser()
      )
      .then((user) => {
        if (active) store.dispatch(setSession(user));
      })
      .catch(() => {
        if (active) {
          clearPosSession();
          store.dispatch(clearSession());
        }
      })
      .finally(() => {
        if (active) setRestoringSession(false);
      });
    return () => {
      active = false;
    };
  }, [store]);

  return (
    <Provider store={store}>
      {restoringSession ? (
        <div className='grid min-h-dvh place-items-center bg-background' role='status'>
          <Spinner className='size-6' />
          <span className='sr-only'>Restoring session</span>
        </div>
      ) : (
        children
      )}
    </Provider>
  );
}
