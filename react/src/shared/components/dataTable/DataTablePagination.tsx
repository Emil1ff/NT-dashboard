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
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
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
        pageCount: table.getPageCount(),
        selectedRowCount: table.getSelectedRowIds().length,
        visibleSelectedRowCount: getVisibleSelectedRows(table).length
      })}
    >
      {({ pageIndex, pageSize, pageCount, selectedRowCount, visibleSelectedRowCount }) => (
        <DataTablePaginationContent
          table={table}
          pageIndex={pageIndex}
          pageSize={pageSize}
          pageCount={pageCount}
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
  pageCount: number;
  selectedRowCount: number;
  visibleSelectedRowCount: number;
  pageSizeOptions: number[];
}

type PaginationItem = number | 'start-ellipsis' | 'end-ellipsis';

function getPaginationItems(currentPage: number, pageCount: number): PaginationItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const items: PaginationItem[] = [1, 2];

  if (currentPage > 3) items.push('start-ellipsis');
  if (currentPage > 2 && currentPage < pageCount - 1) items.push(currentPage);
  if (currentPage < pageCount - 2) items.push('end-ellipsis');

  items.push(pageCount - 1, pageCount);
  return items;
}

function DataTablePaginationContent<TData extends RowData>({
  table,
  pageIndex,
  pageSize,
  pageCount,
  selectedRowCount,
  visibleSelectedRowCount,
  pageSizeOptions,
  className,
  ...props
}: DataTablePaginationContentProps<TData>) {
  const pageSizeLabelId = React.useId();
  const currentPage = Math.min(pageIndex + 1, pageCount);
  const canPreviousPage = table.getCanPreviousPage();
  const canNextPage = table.getCanNextPage();
  const dir = useDirection();
  const { t, tp } = useSharedI18n();

  if (pageCount <= 1) return null;
  const paginationItems = getPaginationItems(currentPage, pageCount);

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
      <div className='flex min-w-0 flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-6'>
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
        <nav
          aria-label={t('table.pageOf', { page: currentPage, total: pageCount })}
          className='flex items-center gap-1'
        >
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
          {paginationItems.map((item) =>
            typeof item === 'number' ? (
              <Button
                key={item}
                aria-label={t('table.pageOf', { page: item, total: pageCount })}
                aria-current={item === currentPage ? 'page' : undefined}
                variant={item === currentPage ? 'default' : 'outline'}
                size='icon'
                className='size-8 tabular-nums'
                onClick={() => table.setPageIndex(item - 1)}
              >
                {item}
              </Button>
            ) : (
              <span
                key={item}
                aria-hidden='true'
                className='flex size-8 items-center justify-center text-sm text-muted-foreground'
              >
                …
              </span>
            )
          )}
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
        </nav>
      </div>
    </div>
  );
}
