'use client';

import { clearSession, setSession } from '@core/store/slices/authSlice';
import type { UserProfile } from '@services/api/auth/authTypes';
import { getStoredDemoUser } from '@services/api/auth/authMock';
import { getCurrentUser } from '@services/api/auth/authApi';
import { clearPosSession, hasPosSession, isPosConfigured } from '@services/api/pos/posClient';
import { Provider } from 'react-redux';
import { useEffect, useState, type ReactNode } from 'react';
import { makeStore, type AppStore } from '@core/store/store';

interface StoreProviderProps {
  children: ReactNode;
  initialUser?: UserProfile | null;
}

export function StoreProvider({ children, initialUser }: StoreProviderProps) {
  const [store] = useState<AppStore>(() => {
    const instance = makeStore();
    const user = isPosConfigured() ? null : initialUser ?? getStoredDemoUser();
    instance.dispatch(user ? setSession(user) : clearSession());
    return instance;
  });

  useEffect(() => {
    if (isPosConfigured()) {
      if (!hasPosSession()) {
        store.dispatch(clearSession());
        return;
      }
      let active = true;
      getCurrentUser().then((user) => { if (active) store.dispatch(setSession(user)); })
        .catch(() => { if (active) { clearPosSession(); store.dispatch(clearSession()); } });
      return () => { active = false; };
    }
    if (initialUser !== undefined) {
      const user = initialUser ?? getStoredDemoUser();
      store.dispatch(user ? setSession(user) : clearSession());
    }
  }, [store, initialUser]);

  return <Provider store={store}>{children}</Provider>;
}
