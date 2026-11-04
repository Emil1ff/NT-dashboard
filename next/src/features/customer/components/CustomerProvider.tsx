'use client';

import { useState, type ReactNode } from 'react';
import { useAppStore } from '@core/store/hooks';
import { hydrateCustomers } from '@core/store/slices/customerSlice';
import type { CustomersResponse } from '@services/api/customer/customerTypes';

interface CustomerProviderProps {
  data: CustomersResponse;
  children: ReactNode;
}

export function CustomerProvider({ data, children }: CustomerProviderProps) {
  const store = useAppStore();

  useState(() => {
    store.dispatch(hydrateCustomers(data));
    return true;
  });

  return children;
}
