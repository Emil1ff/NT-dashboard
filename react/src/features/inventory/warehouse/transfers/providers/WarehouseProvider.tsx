'use client';

import { useState, type ReactNode } from 'react';
import { useAppStore } from '@core/store/hooks';
import { hydrateWarehouseData } from '@core/store/slices/warehouseSlice';
import type { WarehouseDataResponse } from '@services/api/warehouse/warehouseTypes';

export function WarehouseProvider({
  data,
  children
}: {
  data: WarehouseDataResponse;
  children: ReactNode;
}) {
  const store = useAppStore();

  useState(() => {
    store.dispatch(hydrateWarehouseData(data));
    return true;
  });

  return children;
}
