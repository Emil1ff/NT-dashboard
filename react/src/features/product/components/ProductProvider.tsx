'use client';

import { useState, type ReactNode } from 'react';
import { hydrateProducts } from '@core/store/slices/productSlice';
import type { ProductFilters, ProductsResponse } from '@services/api/product/productTypes';
import { useAppStore } from '@core/store/hooks';

interface ProductProviderProps {
  filters: ProductFilters;
  data: ProductsResponse;
  children: ReactNode;
}

/** Hydrates the product slice with the response already loaded by the Server Component. */
export function ProductProvider({ filters, data, children }: ProductProviderProps) {
  const store = useAppStore();

  useState(() => {
    store.dispatch(hydrateProducts({ filters, data }));
    return true;
  });

  return children;
}
