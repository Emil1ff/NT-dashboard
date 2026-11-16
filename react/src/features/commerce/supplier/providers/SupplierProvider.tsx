'use client';

import { useState, type ReactNode } from 'react';
import { useAppStore } from '@core/store/hooks';
import { hydrateSuppliers } from '@core/store/slices/supplierSlice';
import type { SuppliersResponse } from '@services/api/supplier/supplierTypes';

interface SupplierProviderProps {
  data: SuppliersResponse;
  children: ReactNode;
}

export function SupplierProvider({ data, children }: SupplierProviderProps) {
  const store = useAppStore();

  useState(() => {
    store.dispatch(hydrateSuppliers(data));
    return true;
  });

  return children;
}
