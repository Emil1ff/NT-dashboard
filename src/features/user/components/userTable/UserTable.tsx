'use client';

import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector, useAppStore } from '@core/store/hooks';
import {
  fetchUsers,
  getUserListKey,
  selectUserError,
  selectUserListKey,
  selectUserListStatus,
  selectUsers,
  selectUserTotal
} from '@core/store/slices/userSlice';
import { DataTable } from '@shared/components/dataTable/DataTable';
import { DataTableToolbar } from '@shared/components/dataTable/DataTableToolbar';
import { useDataTable } from '@shared/hooks/useDataTable';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { getSortingStateParser } from '@shared/lib/dataTableParsers';
import { columns } from './UserColumns';

export function UserTable() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const users = useAppSelector(selectUsers);
  const total = useAppSelector(selectUserTotal);
  const listStatus = useAppSelector(selectUserListStatus);
  const error = useAppSelector(selectUserError);
  const [params] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    name: parseAsString,
    role: parseAsString,
    // Same parser as the server searchParamsCache, so the prefetched query key matches
    sort: getSortingStateParser().withDefault([])
  });

  const serializedSort = params.sort.length > 0 ? JSON.stringify(params.sort) : undefined;
  const filters = useMemo(
    () => ({
      page: params.page,
      limit: params.perPage,
      ...(params.name && { search: params.name }),
      ...(params.role && { roles: params.role }),
      ...(serializedSort && { sort: serializedSort })
    }),
    [params.name, params.page, params.perPage, params.role, serializedSort]
  );
  const requestedListKey = getUserListKey(filters);

  useEffect(() => {
    if (selectUserListKey(store.getState()) === requestedListKey) return;
    const request = dispatch(fetchUsers(filters));
    return () => request.abort();
  }, [dispatch, filters, requestedListKey, store]);

  const pageCount = Math.ceil(total / params.perPage);

  const { table } = useDataTable({
    data: users,
    columns,
    pageCount,
    shallow: true,
    debounceMs: 500,
    initialState: {
      columnPinning: { start: [], end: ['actions'] }
    }
  });

  if (listStatus === 'loading' && users.length === 0) {
    return <UserTableSkeleton />;
  }

  if (listStatus === 'failed' && users.length === 0) {
    return <div className='text-destructive py-8 text-center text-sm'>{error}</div>;
  }

  return (
    <DataTable table={table}>
      <DataTableToolbar table={table} />
    </DataTable>
  );
}

export function UserTableSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-4'>
      <div className='bg-muted h-10 w-full rounded' />
      <div className='bg-muted h-96 w-full rounded-lg' />
      <div className='bg-muted h-10 w-full rounded' />
    </div>
  );
}
