'use client';

import { type Column, type ReactTable, type RowData, Subscribe } from '@tanstack/react-table';
import { cn } from '@shared/lib/utils';
import * as React from 'react';

import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';

import { DataTableDateFilter } from '@shared/components/dataTable/DataTableDateFilter';
import { DataTableFacetedFilter } from '@shared/components/dataTable/DataTableFacetedFilter';
import { DataTableSliderFilter } from '@shared/components/dataTable/DataTableSliderFilter';
import { DataTableViewOptions } from '@shared/components/dataTable/DataTableViewOptions';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { IconX } from '@tabler/icons-react';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface DataTableToolbarProps<TData extends RowData> extends React.ComponentProps<'div'> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  showViewOptions?: boolean;
}

export function DataTableToolbar<TData extends RowData>({
  table,
  children,
  showViewOptions = true,
  className,
  ...props
}: DataTableToolbarProps<TData>) {
  const { t } = useSharedI18n();
  const columns = table
    .getAllColumns()
    .filter((column) => column.getCanFilter() && column.columnDef.meta?.variant);

  function onReset() {
    table.resetColumnFilters(true);
    table.resetJoinOperator(true);
  }

  return (
    <div
      data-slot='data-table-toolbar'
      className={cn(
        'flex min-w-0 w-full flex-col gap-3 p-1 2xl:flex-row 2xl:items-start 2xl:justify-between',
        className
      )}
      {...props}
    >
      <div className='flex w-full min-w-0 flex-wrap items-center gap-2 2xl:flex-1'>
        {columns.map((column) => (
          <DataTableToolbarFilter key={column.id} column={column} />
        ))}
        {columns.length > 0 && (
          <Subscribe source={table.atoms.columnFilters} selector={(filters) => filters.length > 0}>
            {(isFiltered) =>
              isFiltered && (
                <Button
                  aria-label={t('table.clearFilters')}
                  variant='outline'
                  className='border-dashed'
                  onClick={onReset}
                >
                  <IconX />
                  {t('table.reset')}
                </Button>
              )
            }
          </Subscribe>
        )}
      </div>
      <div className='flex w-full min-w-0 flex-wrap items-center gap-2 2xl:w-auto 2xl:justify-end'>
        {children}
        {showViewOptions && table.getAllLeafColumns().some((column) => column.getCanHide()) ? (
          <DataTableViewOptions table={table} align='end' />
        ) : null}
      </div>
    </div>
  );
}
interface DataTableToolbarFilterProps<TData extends RowData> {
  column: Column<DataTableFeatures, TData>;
}

function DataTableToolbarFilter<TData extends RowData>({
  column
}: DataTableToolbarFilterProps<TData>) {
  const columnMeta = column.columnDef.meta;
  if (!columnMeta?.variant) return null;

  const title = columnMeta.label ?? column.id;
  const placeholder = columnMeta.placeholder ?? columnMeta.label;

  switch (columnMeta.variant) {
    case 'text':
      return (
        <DataTableFilterInput
          column={column}
          placeholder={placeholder}
          className='min-w-48 flex-1 sm:w-56 sm:flex-none'
        />
      );

    case 'number':
      return (
        <div className='relative'>
          <DataTableFilterInput
            column={column}
            type='number'
            inputMode='numeric'
            placeholder={placeholder}
            className={cn('w-30', columnMeta.unit && 'pe-8')}
          />
          {columnMeta.unit && (
            <span className='absolute inset-e-0 top-0 bottom-0 flex items-center rounded-e-md bg-accent px-2 text-sm text-muted-foreground'>
              {columnMeta.unit}
            </span>
          )}
        </div>
      );

    case 'range':
      return <DataTableSliderFilter column={column} title={title} />;

    case 'date':
    case 'dateRange':
      return (
        <DataTableDateFilter
          column={column}
          title={title}
          multiple={columnMeta.variant === 'dateRange'}
        />
      );

    case 'select':
    case 'multiSelect':
      return (
        <DataTableFacetedFilter
          column={column}
          title={title}
          options={columnMeta.options ?? []}
          multiple={columnMeta.variant === 'multiSelect'}
        />
      );

    default:
      return null;
  }
}

function readFilterInputValue(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.join(',');
  }

  return '';
}

interface DataTableFilterInputProps<TData extends RowData> extends React.ComponentProps<'input'> {
  column: Column<DataTableFeatures, TData>;
}

function DataTableFilterInput<TData extends RowData>({
  column,
  type = 'text',
  ...props
}: DataTableFilterInputProps<TData>) {
  return (
    <Subscribe source={column.table.atoms.columnFilters} selector={() => column.getFilterValue()}>
      {(filterValue) => (
        <Input
          type={type}
          {...props}
          value={readFilterInputValue(filterValue)}
          onChange={(event) => column.setFilterValue(event.target.value || undefined)}
        />
      )}
    </Subscribe>
  );
}
