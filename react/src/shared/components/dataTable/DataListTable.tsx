'use client';

import type { ComponentType } from 'react';
import type { ReactTable, RowData } from '@tanstack/react-table';
import { useDataTable, type UseDataTableProps } from '@shared/hooks/useDataTable';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { DataTable } from './DataTable';
import { DataTableToolbar } from './DataTableToolbar';
import { Icons } from '@shared/components/Icons';
import { Alert, AlertDescription, AlertTitle } from '@shared/components/ui/Alert';
import { Button } from '@shared/components/ui/Button';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

type DataListActionComponent<TData extends RowData, TActionProps extends object> = ComponentType<
  TActionProps & { table: ReactTable<DataTableFeatures, TData, unknown> }
>;

interface DataListTableProps<TData extends RowData, TActionProps extends object> {
  options: UseDataTableProps<TData>;
  ariaLabel: string;
  fillRows?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  showViewOptions?: boolean;
  showRows?: boolean;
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
  loading = false,
  error,
  onRetry,
  showViewOptions = true,
  showRows = true,
  actionComponent: Actions,
  actionProps
}: DataListTableProps<TData, TActionProps>) {
  const { t } = useSharedI18n();
  const { table } = useDataTable({
    ...options,
    getRowId:
      options.getRowId ??
      ((row, index, parent) => {
        const id = row && typeof row === 'object' && 'id' in row ? row.id : undefined;
        if (typeof id === 'string' || typeof id === 'number') return String(id);
        return parent ? `${parent.id}.${index}` : String(index);
      })
  });

  if (error && !loading) {
    return (
      <div className='flex min-h-72 flex-1 items-center justify-center rounded-lg border p-6'>
        <Alert variant='destructive' className='max-w-2xl p-4'>
          <Icons.warning />
          <AlertTitle>{t('common.error')}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
          {onRetry ? (
            <Button className='mt-4 w-fit' variant='outline' onClick={onRetry}>
              <Icons.refresh data-icon='inline-start' />
              {t('common.tryAgain')}
            </Button>
          ) : null}
        </Alert>
      </div>
    );
  }

  const toolbar = (
    <DataTableToolbar table={table} showViewOptions={showRows && showViewOptions}>
      {Actions ? <Actions table={table} {...(actionProps as TActionProps)} /> : null}
    </DataTableToolbar>
  );
  return showRows ? (
    <DataTable table={table} fillRows={fillRows} loading={loading} aria-label={ariaLabel}>
      {toolbar}
    </DataTable>
  ) : (
    toolbar
  );
}
