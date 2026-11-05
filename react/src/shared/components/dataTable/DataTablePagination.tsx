'use client';

import type { ReactTable, RowData } from '@tanstack/react-table';

import { cn } from '@shared/lib/utils';
import * as React from 'react';

import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';

import { getVisibleSelectedRows } from '@shared/lib/dataTableUtils';
import { Button } from '@shared/components/ui/Button';
import { useDirection } from '@shared/components/ui/Direction';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import {
  IconChevronsLeft,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsRight
} from '@tabler/icons-react';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface DataTablePaginationProps<TData extends RowData> extends React.ComponentProps<'div'> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  pageSizeOptions?: number[];
}

export function DataTablePagination<TData extends RowData>({
  table,
  pageSizeOptions = [10, 20, 30, 40, 50],
  className,
  ...props
}: DataTablePaginationProps<TData>) {
  return (
    <table.Subscribe
      selector={(state) => ({
        pageIndex: state.pagination.pageIndex,
        pageSize: state.pagination.pageSize,
        selectedRowCount: table.getSelectedRowIds().length,
        visibleSelectedRowCount: getVisibleSelectedRows(table).length
      })}
    >
      {({ pageIndex, pageSize, selectedRowCount, visibleSelectedRowCount }) => (
        <DataTablePaginationContent
          table={table}
          pageIndex={pageIndex}
          pageSize={pageSize}
          selectedRowCount={selectedRowCount}
          visibleSelectedRowCount={visibleSelectedRowCount}
          pageSizeOptions={pageSizeOptions}
          className={className}
          {...props}
        />
      )}
    </table.Subscribe>
  );
}

interface DataTablePaginationContentProps<
  TData extends RowData
> extends React.ComponentProps<'div'> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  pageIndex: number;
  pageSize: number;
  selectedRowCount: number;
  visibleSelectedRowCount: number;
  pageSizeOptions: number[];
}

function DataTablePaginationContent<TData extends RowData>({
  table,
  pageIndex,
  pageSize,
  selectedRowCount,
  visibleSelectedRowCount,
  pageSizeOptions,
  className,
  ...props
}: DataTablePaginationContentProps<TData>) {
  const pageSizeLabelId = React.useId();
  const pageCount = Math.max(table.getPageCount(), 1);
  const canPreviousPage = table.getCanPreviousPage();
  const canNextPage = table.getCanNextPage();
  const dir = useDirection();
  const { t, tp } = useSharedI18n();

  return (
    <div
      data-slot='data-table-pagination'
      className={cn(
        'flex w-full min-w-0 flex-col items-stretch gap-2 p-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
        className
      )}
      {...props}
    >
      <div role='status' className='text-sm text-muted-foreground'>
        {tp('table.selected', selectedRowCount)}
        {selectedRowCount > visibleSelectedRowCount
          ? ` (${t('table.notShown', { count: selectedRowCount - visibleSelectedRowCount })})`
          : ''}
        .
      </div>
      <div className='flex min-w-0 flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-6 lg:gap-8'>
        <div className='hidden items-center gap-2 sm:flex'>
          <p id={pageSizeLabelId} className='text-sm font-medium whitespace-nowrap'>
            {t('table.rowsPerPage')}
          </p>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              if (value == null) return;
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger
              aria-labelledby={pageSizeLabelId}
              className='h-8 w-18 [&[data-size]]:h-8'
            >
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side='top' dir={dir}>
              <SelectGroup>
                {pageSizeOptions.map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div
          role='status'
          className='flex items-center justify-center text-sm font-medium whitespace-nowrap'
        >
          {t('table.pageOf', { page: pageIndex + 1, total: pageCount })}
        </div>
        <div className='flex items-center gap-1'>
          <Button
            aria-label={t('table.firstPage')}
            variant='outline'
            size='icon'
            className='hidden size-8 lg:flex'
            onClick={() => table.setPageIndex(0)}
            disabled={!canPreviousPage}
          >
            <IconChevronsLeft className='rtl:rotate-180' />
          </Button>
          <Button
            aria-label={t('table.previousPage')}
            variant='outline'
            size='icon'
            className='size-8'
            onClick={() => table.previousPage()}
            disabled={!canPreviousPage}
          >
            <IconChevronLeft className='rtl:rotate-180' />
          </Button>
          <Button
            aria-label={t('table.nextPage')}
            variant='outline'
            size='icon'
            className='size-8'
            onClick={() => table.nextPage()}
            disabled={!canNextPage}
          >
            <IconChevronRight className='rtl:rotate-180' />
          </Button>
          <Button
            aria-label={t('table.lastPage')}
            variant='outline'
            size='icon'
            className='hidden size-8 lg:flex'
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={!canNextPage}
          >
            <IconChevronsRight className='rtl:rotate-180' />
          </Button>
        </div>
      </div>
    </div>
  );
}
