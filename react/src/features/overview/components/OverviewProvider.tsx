'use client';

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useAppDispatch } from '@core/store/hooks';
import { hydrateOverview } from '@core/store/slices/overviewSlice';
import type { OverviewData } from '@services/api/overview/overviewTypes';

interface OverviewProviderProps {
  children: ReactNode;
  initialData: OverviewData;
}

const OverviewInitialDataContext = createContext<OverviewData | null>(null);

export function OverviewProvider({ children, initialData }: OverviewProviderProps) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(hydrateOverview(initialData));
  }, [dispatch, initialData]);

  return (
    <OverviewInitialDataContext.Provider value={initialData}>
      {children}
    </OverviewInitialDataContext.Provider>
  );
}

export function useOverviewInitialData(): OverviewData {
  const data = useContext(OverviewInitialDataContext);
  if (!data) throw new Error('useOverviewInitialData must be used within OverviewProvider');
  return data;
}
