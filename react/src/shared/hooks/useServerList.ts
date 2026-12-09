import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, useQueryState } from 'nuqs';
import type { RowData } from '@tanstack/react-table';
import { useAccess } from '@core/access/AccessProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import type { ListPageRequest } from '@shared/lib/listPageRequest';
import type { UseDataTableProps } from './useDataTable';
import { useListRequest } from './useListRequest';

export function useServerList<T extends RowData, Response>(
  key: readonly unknown[],
  columns: UseDataTableProps<T>['columns'],
  load: (options: ListPageRequest) => Promise<Response>,
  getTotal: (data: Response) => number,
  {
    pageSize = 20,
    enabled = true,
    queryKeys
  }: {
    pageSize?: number;
    enabled?: boolean;
    queryKeys?: UseDataTableProps<T>['queryKeys'];
  } = {}
) {
  const request = useListRequest(columns, pageSize, queryKeys);
  const { access } = useAccess();
  const userId = useAppSelector(selectCurrentUser)?.id;
  const permissionKey = useMemo(
    () => Object.keys(access.permissions).toSorted().join(','),
    [access.permissions]
  );
  const [, setPage] = useQueryState(queryKeys?.page ?? 'page', parseAsInteger.withDefault(1));
  const result = useQuery({
    queryKey: ['server-list', userId, access.branch_id, permissionKey, ...key, request],
    queryFn: ({ signal }) => load({ ...request, signal }),
    enabled,
    retry: false
  });
  const pageCount = result.data
    ? Math.max(1, Math.ceil(getTotal(result.data) / (request.perPage ?? pageSize)))
    : 1;
  const outsidePage = result.isSuccess && (request.page ?? 1) > pageCount;

  useEffect(() => {
    if (outsidePage) void setPage(pageCount);
  }, [outsidePage, pageCount, setPage]);

  return {
    data: result.data,
    pageCount,
    loading: enabled && (result.isPending || outsidePage),
    refreshing: enabled && result.isFetching,
    error: result.error?.message,
    refresh: async () => {
      if (enabled) await result.refetch({ throwOnError: true });
    }
  };
}
