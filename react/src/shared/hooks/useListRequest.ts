import { useMemo } from 'react';
import { useOptimisticSearchParams } from 'nuqs/adapters/react-router/v7';
import type { RowData } from '@tanstack/react-table';
import type { ListPageRequest } from '@shared/lib/listPageRequest';
import { getListColumnId, type UseDataTableProps } from './useDataTable';
import { getColumnFilterParser, getSortingStateParser } from '@shared/lib/dataTableParsers';

type Columns<T extends RowData> = UseDataTableProps<T>['columns'];

export function useListRequest<T extends RowData>(
  columns: Columns<T>,
  pageSize: number,
  keys?: UseDataTableProps<T>['queryKeys']
): ListPageRequest & {
  query: { list_sort?: string; list_filters?: string; list_join?: 'or' };
} {
  const search = useOptimisticSearchParams().toString();
  const filtersKey = JSON.stringify(
    columns.flatMap((column) => {
      const id = getListColumnId(column);
      return id && column.enableColumnFilter ? [[id, column.meta?.variant ?? 'text']] : [];
    })
  );
  const sortableKey = JSON.stringify(
    columns.flatMap((column) => {
      const id = getListColumnId(column);
      return id &&
        ('accessorKey' in column || 'accessorFn' in column) &&
        column.enableSorting !== false
        ? [id]
        : [];
    })
  );
  const pageKey = keys?.page ?? 'page';
  const perPageKey = keys?.perPage ?? 'perPage';
  const sortKey = keys?.sort ?? 'sort';
  const filterPrefix = keys?.filterPrefix ?? '';
  const joinKey = keys?.joinOperator ?? 'joinOperator';

  return useMemo(() => {
    const params = new URLSearchParams(search);
    const fields = JSON.parse(filtersKey) as Array<
      [string, NonNullable<Columns<T>[number]['meta']>['variant']]
    >;
    const sort = getSortingStateParser(JSON.parse(sortableKey) as string[]).parse(
      params.get(sortKey) ?? ''
    );
    const filters = fields.flatMap(([id, variant]) =>
      (
        getColumnFilterParser(id, variant ?? 'text').parse(params.getAll(filterPrefix + id)) ?? []
      ).map(({ operator, value }) => ({
        id,
        operator,
        value,
        ...(variant && ['date', 'dateRange', 'number', 'range'].includes(variant)
          ? { variant }
          : {})
      }))
    );

    return {
      page: positiveInteger(params.get(pageKey), 1),
      perPage: Math.min(100, positiveInteger(params.get(perPageKey), pageSize)),
      query: {
        list_sort: sort?.length ? JSON.stringify(sort) : undefined,
        list_filters: filters.length ? JSON.stringify(filters) : undefined,
        list_join: filters.length > 1 && params.get(joinKey) === 'or' ? 'or' : undefined
      }
    };
  }, [
    search,
    filtersKey,
    sortableKey,
    pageKey,
    perPageKey,
    pageSize,
    sortKey,
    joinKey,
    filterPrefix
  ]);
}

function positiveInteger(value: string | null, fallback: number) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}
