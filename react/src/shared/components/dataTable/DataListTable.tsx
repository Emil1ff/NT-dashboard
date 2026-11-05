'use client';

import type { ComponentType } from 'react';
import type { ReactTable, RowData } from '@tanstack/react-table';
import { useDataTable, type UseDataTableProps } from '@shared/hooks/useDataTable';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { DataTable } from './DataTable';
import { DataTableToolbar } from './DataTableToolbar';

type DataListActionComponent<TData extends RowData, TActionProps extends object> = ComponentType<
  TActionProps & { table: ReactTable<DataTableFeatures, TData, unknown> }
>;

interface DataListTableProps<TData extends RowData, TActionProps extends object> {
  options: UseDataTableProps<TData>;
  ariaLabel: string;
  fillRows?: boolean;
  actionComponent?: DataListActionComponent<TData, TActionProps>;
  actionProps?: TActionProps;
}

/**
 * Canonical table shell for every list page in the React app.
 * Domain features provide data, columns, and actions; responsive table behavior stays shared.
 */
export function DataListTable<TData extends RowData, TActionProps extends object = object>({
  options,
  ariaLabel,
  fillRows,
  actionComponent: Actions,
  actionProps
}: DataListTableProps<TData, TActionProps>) {
  const { table } = useDataTable(options);

  return (
    <DataTable table={table} fillRows={fillRows} aria-label={ariaLabel}>
      <DataTableToolbar table={table}>
        {Actions ? <Actions table={table} {...(actionProps as TActionProps)} /> : null}
      </DataTableToolbar>
    </DataTable>
  );
}
