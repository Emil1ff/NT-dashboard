'use client';

import { type ReactTable, type RowData, Subscribe } from '@tanstack/react-table';
import { cn } from '@shared/lib/utils';
import * as React from 'react';

import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';

import { Button } from '@shared/components/ui/Button';
import { useDirection } from '@shared/components/ui/Direction';
import {
  Faceted,
  FacetedContent,
  FacetedEmpty,
  FacetedGroup,
  FacetedInput,
  FacetedItem,
  FacetedItemIndicator,
  FacetedList,
  FacetedTrigger
} from '@shared/components/ui/Faceted';
import { IconSettings } from '@tabler/icons-react';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface DataTableViewOptionsProps<TData extends RowData> extends React.ComponentProps<
  typeof FacetedContent
> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  disabled?: boolean;
}

export function DataTableViewOptions<TData extends RowData>({
  table,
  disabled,
  className,
  ...props
}: DataTableViewOptionsProps<TData>) {
  const dir = useDirection();
  const { t } = useSharedI18n();
  const columns = React.useMemo(
    () =>
      table
        .getAllColumns()
        .filter((column) => typeof column.accessorFn !== 'undefined' && column.getCanHide()),
    [table]
  );

  return (
    <Subscribe source={table.atoms.columnVisibility}>
      {(columnVisibility) => (
        <Faceted
          multiple
          value={columns
            .filter((column) => columnVisibility[column.id] !== false)
            .map((column) => column.id)}
        >
          <FacetedTrigger
            render={
              <Button
                aria-label={t('table.viewColumns')}
                variant='outline'
                className='ms-auto hidden lg:flex'
                disabled={disabled}
              />
            }
          >
            <IconSettings className='text-muted-foreground' />
            {/* {t('table.view')} */}
          </FacetedTrigger>
          <FacetedContent
            aria-label={t('table.columns')}
            dir={dir}
            align='center'
            className={cn('w-44', className)}
            {...props}
          >
            <FacetedInput placeholder={t('table.searchColumns')} />
            <FacetedList>
              <FacetedEmpty>{t('table.noColumns')}</FacetedEmpty>
              <FacetedGroup>
                {columns.map((column) => (
                  <FacetedItem
                    key={column.id}
                    value={column.id}
                    onSelect={() => column.toggleVisibility()}
                  >
                    <span className='truncate'>{column.columnDef.meta?.label ?? column.id}</span>
                    <FacetedItemIndicator />
                  </FacetedItem>
                ))}
              </FacetedGroup>
            </FacetedList>
          </FacetedContent>
        </Faceted>
      )}
    </Subscribe>
  );
}
