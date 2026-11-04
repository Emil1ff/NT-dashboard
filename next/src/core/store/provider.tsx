'use client';

import { clearSession, setSession } from '@core/store/slices/authSlice';
import type { UserProfile } from '@services/api/auth/authTypes';
import { Provider } from 'react-redux';
import { useEffect, useState, type ReactNode } from 'react';
import { makeStore, type AppStore } from '@core/store/store';

interface StoreProviderProps {
  children: ReactNode;
  initialUser?: UserProfile | null;
}

export function StoreProvider({ children, initialUser = null }: StoreProviderProps) {
  const [store] = useState<AppStore>(() => {
    const instance = makeStore();
    instance.dispatch(initialUser ? setSession(initialUser) : clearSession());
    return instance;
  });

  useEffect(() => {
    store.dispatch(initialUser ? setSession(initialUser) : clearSession());
  }, [store, initialUser]);

  return <Provider store={store}>{children}</Provider>;
}
