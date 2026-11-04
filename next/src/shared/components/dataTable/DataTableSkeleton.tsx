'use client';

import type * as React from 'react';

import { cn } from '@shared/lib/utils';

import { Skeleton } from '@shared/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';
import styles from '@shared/components/dataTable/dataTableResponsive.module.css';

interface DataTableSkeletonProps extends React.ComponentProps<'div'> {
  columnCount: number;
  rowCount?: number;
  filterCount?: number;
  cellWidths?: string[];
  withViewOptions?: boolean;
  withPagination?: boolean;
  shrinkZero?: boolean;
}

export function DataTableSkeleton({
  columnCount,
  rowCount = 10,
  filterCount = 0,
  cellWidths = ['auto'],
  withViewOptions = true,
  withPagination = true,
  shrinkZero = false,
  className,
  ...props
}: DataTableSkeletonProps) {
  const { t } = useSharedI18n();
  const cozyCellWidths = Array.from(
    { length: columnCount },
    (_, index) => cellWidths[index % cellWidths.length] ?? 'auto'
  );

  return (
    <div
      data-slot='data-table-skeleton'
      role='status'
      className={cn('flex min-w-0 flex-1 flex-col space-y-4', styles.root, className)}
      {...props}
    >
      <span className='sr-only'>{t('table.loading')}</span>
      <div aria-hidden='true' className='flex w-full flex-wrap items-center gap-2 p-1'>
        <div className='flex w-full flex-wrap items-center gap-2 2xl:flex-1'>
          {filterCount > 0
            ? Array.from({ length: filterCount }).map((_, i) => (
                <Skeleton key={i} className='h-8 w-18 rounded-lg border-dashed' />
              ))
            : null}
        </div>
        {withViewOptions ? (
          <Skeleton className='ms-auto hidden h-8 w-18 rounded-lg lg:flex' />
        ) : null}
      </div>
      <div aria-hidden='true' className={cn('gap-3', styles.cards)}>
        {Array.from({ length: Math.min(rowCount, 6) }).map((_, index) => (
          <div key={index} className='space-y-4 rounded-xl border p-4'>
            <Skeleton className='h-6 w-1/2' />
            <div className='space-y-3 border-t pt-3'>
              <Skeleton className='h-4 w-full' />
              <Skeleton className='h-4 w-4/5' />
              <Skeleton className='h-4 w-3/5' />
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden='true' className={cn('flex-1 rounded-lg border', styles.desktopOnly)}>
        <Table>
          <TableHeader>
            {Array.from({ length: 1 }).map((_, i) => (
              <TableRow key={i} className='hover:bg-transparent'>
                {Array.from({ length: columnCount }).map((_, j) => (
                  <TableHead
                    key={j}
                    style={{
                      width: cozyCellWidths[j],
                      minWidth: shrinkZero ? cozyCellWidths[j] : 'auto'
                    }}
                  >
                    <Skeleton className='h-6 w-full' />
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {Array.from({ length: rowCount }).map((_, i) => (
              <TableRow key={i} className='hover:bg-transparent'>
                {Array.from({ length: columnCount }).map((_, j) => (
                  <TableCell
                    key={j}
                    style={{
                      width: cozyCellWidths[j],
                      minWidth: shrinkZero ? cozyCellWidths[j] : 'auto'
                    }}
                  >
                    <Skeleton className='h-6 w-full' />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {withPagination ? (
        <div
          aria-hidden='true'
          className='flex w-full flex-wrap items-center justify-between gap-4 p-1 sm:gap-8'
        >
          <Skeleton className='h-8 w-40 shrink-0 rounded-lg' />
          <div className='flex items-center gap-4 sm:gap-6 lg:gap-8'>
            <div className='flex items-center gap-2'>
              <Skeleton className='h-8 w-24 rounded-lg' />
              <Skeleton className='h-8 w-18 rounded-lg' />
            </div>
            <div className='flex items-center justify-center text-sm font-medium'>
              <Skeleton className='h-8 w-20 rounded-lg' />
            </div>
            <div className='flex items-center gap-2'>
              <Skeleton className='hidden size-8 rounded-lg lg:block' />
              <Skeleton className='size-8 rounded-lg' />
              <Skeleton className='size-8 rounded-lg' />
              <Skeleton className='hidden size-8 rounded-lg lg:block' />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
