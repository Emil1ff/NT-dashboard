'use client';

import {
  type Cell,
  type ColumnPinningPosition,
  FlexRender,
  type Header,
  type ReactTable,
  type Row,
  type RowData,
  Subscribe
} from '@tanstack/react-table';
import { cn } from '@shared/lib/utils';
import * as React from 'react';

import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';

import {
  getAriaSort,
  getColumnPinningStyle,
  getColumnSizingStyle,
  getVisibleSelectedRows
} from '@shared/lib/dataTableUtils';
import { DataTablePagination } from '@shared/components/dataTable/DataTablePagination';
import { useDirection } from '@shared/components/ui/Direction';
import { ScrollArea, ScrollBar } from '@shared/components/ui/ScrollArea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface DataTableProps<TData extends RowData> extends React.ComponentProps<'div'> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  actionBar?: React.ReactNode;
  fillRows?: boolean;
}

export function DataTable<TData extends RowData>({
  table,
  actionBar,
  fillRows = false,
  children,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: DataTableProps<TData>) {
  const dir = useDirection();
  const stretchRows = fillRows && table.getRowModel().rows.length >= 8;

  return (
    <div
      data-slot='data-table'
      dir={dir}
      className={cn('flex flex-1 flex-col space-y-4', className)}
      {...props}
    >
      {children}
      {/* Local layout patch: table fills the remaining page height and scrolls on both axes */}
      <div className='relative flex flex-1'>
        <div className='absolute inset-0 isolate flex overflow-hidden rounded-lg border'>
          {/* ui/table's overflow-x wrapper would trap the sticky header; let ScrollArea own both axes */}
          <ScrollArea className='h-full w-full [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:z-40 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:rounded-full [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55 [&_[data-slot=table-container]]:overflow-visible'>
            <DataTableLayout
              table={table}
              stretchRows={stretchRows}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
            >
              <DataTableHeader table={table} />
              <DataTableBody table={table} stretchRows={stretchRows} />
            </DataTableLayout>
            <ScrollBar orientation='horizontal' />
          </ScrollArea>
        </div>
      </div>
      <div className='flex flex-col gap-2.5'>
        <DataTablePagination table={table} />
        {actionBar ? <DataTableActionBar table={table} actionBar={actionBar} /> : null}
      </div>
    </div>
  );
}

interface DataTableLayoutProps<TData extends RowData> extends Pick<
  React.ComponentProps<'table'>,
  'aria-label' | 'aria-labelledby'
> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  stretchRows: boolean;
  children: React.ReactNode;
}

function DataTableLayout<TData extends RowData>({
  table,
  stretchRows,
  children,
  ...props
}: DataTableLayoutProps<TData>) {
  return (
    <table.Subscribe
      selector={(state) => ({
        columnOrder: state.columnOrder,
        columnPinning: state.columnPinning,
        columnSizing: state.columnSizing,
        columnVisibility: state.columnVisibility
      })}
    >
      {() => (
        <div
          className={cn(
            'min-w-full [&>[data-slot=table-container]]:min-w-full',
            stretchRows && 'h-full [&>[data-slot=table-container]]:h-full'
          )}
        >
          <Table
            className={cn(stretchRows && 'h-full')}
            style={getColumnSizingStyle(table)}
            {...props}
          >
            {children}
          </Table>
        </div>
      )}
    </table.Subscribe>
  );
}

interface DataTableHeaderProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
}

function DataTableHeader<TData extends RowData>({ table }: DataTableHeaderProps<TData>) {
  return (
    <table.Subscribe
      selector={(state) => ({
        columnOrder: state.columnOrder,
        columnPinning: state.columnPinning,
        columnVisibility: state.columnVisibility
      })}
    >
      {() => (
        // z-30 keeps the sticky header above pinned body cells (z-20) while scrolling
        <TableHeader className='sticky top-0 z-30 bg-muted'>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className='group/row'>
              {headerGroup.headers.map((header) => (
                <DataTableHeadCell
                  key={header.id}
                  header={header}
                  pinned={header.column.getIsPinned()}
                />
              ))}
            </TableRow>
          ))}
        </TableHeader>
      )}
    </table.Subscribe>
  );
}

interface DataTableHeadCellProps<TData extends RowData> {
  header: Header<DataTableFeatures, TData>;
  pinned: ColumnPinningPosition;
}

function DataTableHeadCell<TData extends RowData>({
  header,
  pinned
}: DataTableHeadCellProps<TData>) {
  return (
    <Subscribe
      source={header.column.table.atoms.sorting}
      selector={(sorting) => getAriaSort(sorting, header.column.id)}
    >
      {(ariaSort) => (
        <TableHead
          aria-sort={ariaSort}
          colSpan={header.colSpan}
          className={cn('overflow-hidden', pinned && 'bg-muted')}
          style={getColumnPinningStyle(header.column)}
        >
          {header.isPlaceholder ? null : <FlexRender header={header} />}
        </TableHead>
      )}
    </Subscribe>
  );
}

interface DataTableBodyProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  stretchRows: boolean;
}

function DataTableBody<TData extends RowData>({ table, stretchRows }: DataTableBodyProps<TData>) {
  const { t } = useSharedI18n();
  const rows = table.getRowModel().rows;

  if (!rows.length) {
    return (
      <Subscribe source={table.atoms.columnVisibility}>
        {() => (
          <TableBody>
            <TableRow>
              <TableCell
                colSpan={table.getVisibleLeafColumns().length || 1}
                className='h-24 text-center'
              >
                {t('table.noResults')}
              </TableCell>
            </TableRow>
          </TableBody>
        )}
      </Subscribe>
    );
  }

  return (
    <TableBody className={cn(stretchRows && 'h-full')}>
      {rows.map((row) => (
        <DataTableRow key={row.id} row={row} />
      ))}
    </TableBody>
  );
}

interface DataTableRowProps<TData extends RowData> {
  row: Row<DataTableFeatures, TData>;
}

const DataTableRow = React.memo(DataTableRowImpl) as typeof DataTableRowImpl;

function DataTableRowImpl<TData extends RowData>({ row }: DataTableRowProps<TData>) {
  return (
    <Subscribe
      source={row.table.store}
      selector={(state) => ({
        columnOrder: state.columnOrder,
        columnPinning: state.columnPinning,
        columnVisibility: state.columnVisibility,
        isSelected: state.rowSelection[row.id] === true
      })}
    >
      {({ isSelected }) => (
        <TableRow data-state={isSelected ? 'selected' : undefined} className='group/row'>
          {row.getVisibleCells().map((cell) => (
            <DataTableCell key={cell.id} cell={cell} pinned={cell.column.getIsPinned()} />
          ))}
        </TableRow>
      )}
    </Subscribe>
  );
}

interface DataTableCellProps<TData extends RowData> {
  cell: Cell<DataTableFeatures, TData>;
  pinned: ColumnPinningPosition;
}

const DataTableCell = React.memo(DataTableCellImpl) as typeof DataTableCellImpl;

function DataTableCellImpl<TData extends RowData>({ cell, pinned }: DataTableCellProps<TData>) {
  return (
    <TableCell className={getCellClassName(pinned)} style={getColumnPinningStyle(cell.column)}>
      <FlexRender cell={cell} />
    </TableCell>
  );
}

interface DataTableActionBarProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  actionBar: React.ReactNode;
}

function DataTableActionBar<TData extends RowData>({
  table,
  actionBar
}: DataTableActionBarProps<TData>) {
  return (
    <table.Subscribe selector={() => getVisibleSelectedRows(table).length > 0}>
      {(hasVisibleSelectedRows) => (hasVisibleSelectedRows ? actionBar : null)}
    </table.Subscribe>
  );
}

function getCellClassName(pinned: ColumnPinningPosition) {
  return pinned
    ? 'overflow-hidden bg-background transition-colors group-hover/row:bg-[color-mix(in_srgb,var(--muted)_50%,var(--background))] group-has-aria-expanded/row:bg-[color-mix(in_srgb,var(--muted)_50%,var(--background))] group-data-[state=selected]/row:bg-muted'
    : 'overflow-hidden';
}
