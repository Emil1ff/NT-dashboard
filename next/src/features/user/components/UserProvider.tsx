'use client';

import { useState, type ReactNode } from 'react';
import { hydrateUsers } from '@core/store/slices/userSlice';
import type { UserFilters, UsersResponse } from '@services/api/user/userTypes';
import { useAppStore } from '@core/store/hooks';

interface UserProviderProps {
  filters: UserFilters;
  data: UsersResponse;
  children: ReactNode;
}

/** Hydrates the user slice with the response already loaded by the Server Component. */
export function UserProvider({ filters, data, children }: UserProviderProps) {
  const store = useAppStore();

  useState(() => {
    store.dispatch(hydrateUsers({ filters, data }));
    return true;
  });

  return children;
}
