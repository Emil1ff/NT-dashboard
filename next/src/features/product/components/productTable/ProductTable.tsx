'use client';

import { useEffect, useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector, useAppStore } from '@core/store/hooks';
import {
  fetchProducts,
  getProductListKey,
  selectProductListKey,
  selectProductListStatus,
  selectProducts,
  selectProductTotal
} from '@core/store/slices/productSlice';
import { DataTable } from '@shared/components/dataTable/DataTable';
import { DataTableToolbar } from '@shared/components/dataTable/DataTableToolbar';
import { useDataTable } from '@shared/hooks/useDataTable';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { getSortingStateParser } from '@shared/lib/dataTableParsers';
import { getProductColumns } from './ProductColumns';

export function ProductTable() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const products = useAppSelector(selectProducts);
  const total = useAppSelector(selectProductTotal);
  const listStatus = useAppSelector(selectProductListStatus);
  const { t } = useI18n();
  const columns = useMemo(() => getProductColumns(t), [t]);
  const [params] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    name: parseAsString,
    category: parseAsString,
    // Same parser as the server searchParamsCache, so the prefetched query key matches
    sort: getSortingStateParser().withDefault([])
  });

  const serializedSort = params.sort.length > 0 ? JSON.stringify(params.sort) : undefined;
  const filters = useMemo(
    () => ({
      page: params.page,
      limit: params.perPage,
      ...(params.name && { search: params.name }),
      ...(params.category && { categories: params.category }),
      ...(serializedSort && { sort: serializedSort })
    }),
    [params.category, params.name, params.page, params.perPage, serializedSort]
  );
  const requestedListKey = getProductListKey(filters);

  useEffect(() => {
    if (selectProductListKey(store.getState()) === requestedListKey) return;
    const request = dispatch(fetchProducts(filters));
    return () => request.abort();
  }, [dispatch, filters, requestedListKey, store]);

  const pageCount = Math.ceil(total / params.perPage);

  const { table } = useDataTable({
    data: products,
    columns,
    pageCount,
    shallow: true,
    debounceMs: 500,
    initialState: {
      columnPinning: { start: [], end: ['actions'] }
    }
  });

  if (listStatus === 'loading' && products.length === 0) {
    return <ProductTableSkeleton />;
  }

  if (listStatus === 'failed' && products.length === 0) {
    return (
      <div className='text-destructive py-8 text-center text-sm'>{t('product.loadError')}</div>
    );
  }

  return (
    <DataTable table={table} aria-label={t('product.table.listTitle')}>
      <DataTableToolbar table={table} />
    </DataTable>
  );
}

function ProductTableSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-4'>
      <div className='bg-muted h-10 w-full rounded' />
      <div className='bg-muted h-96 w-full rounded-lg' />
      <div className='bg-muted h-10 w-full rounded' />
    </div>
  );
}
