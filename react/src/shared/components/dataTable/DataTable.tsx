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
import { DataTableSkeleton } from '@shared/components/dataTable/DataTableSkeleton';
import {
  DataTableEmptyState,
  type DataTableEmptyStateVariant
} from '@shared/components/dataTable/DataTableEmptyState';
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
import styles from '@shared/components/dataTable/dataTableResponsive.module.css';

interface DataTableProps<TData extends RowData> extends React.ComponentProps<'div'> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  actionBar?: React.ReactNode;
  fillRows?: boolean;
  loading?: boolean;
}

export function DataTable<TData extends RowData>({
  table,
  actionBar,
  fillRows = false,
  loading = false,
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
      aria-busy={loading}
      dir={dir}
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col space-y-4', styles.root, className)}
      {...props}
    >
      {children}
      {loading ? (
        <DataTableSkeleton
          aria-label={ariaLabel}
          columnCount={table.getVisibleLeafColumns().length}
          rowCount={8}
          withViewOptions={false}
          withPagination={false}
        />
      ) : (
        <>
          <DataTableMobileCards table={table} />
          {/* Local layout patch: table fills the remaining page height and scrolls on both axes */}
          <div
            className={cn(
              'relative min-w-0 flex-1 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-500',
              styles.tableViewport
            )}
          >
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
        </>
      )}
    </div>
  );
}

function getRenderedHeaderLabel(value: unknown): string | undefined {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (!React.isValidElement<{ label?: unknown; children?: unknown }>(value)) return undefined;

  const label = value.props.label;
  if (typeof label === 'string' || typeof label === 'number') return String(label);

  const children = value.props.children;
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  return undefined;
}

function getMobileLabel<TData extends RowData>(cell: Cell<DataTableFeatures, TData>): string {
  const column = cell.column;
  const metaLabel = column.columnDef.meta?.label;
  if (metaLabel) return metaLabel;

  const headerDefinition = column.columnDef.header;
  if (typeof headerDefinition === 'string') return headerDefinition;

  if (typeof headerDefinition === 'function') {
    const matchingHeader = column.table
      .getFlatHeaders()
      .find((header) => header.column.id === column.id);

    if (matchingHeader) {
      try {
        const renderedLabel = getRenderedHeaderLabel(headerDefinition(matchingHeader.getContext()));
        if (renderedLabel) return renderedLabel;
      } catch {
        // Custom header components may not be directly callable; the column id is the safe fallback.
      }
    }
  }

  return column.id;
}

function DataTableMobileCards<TData extends RowData>({
  table
}: {
  table: ReactTable<DataTableFeatures, TData, unknown>;
}) {
  return (
    <table.Subscribe
      selector={(state) => ({
        columnFilters: state.columnFilters,
        columnOrder: state.columnOrder,
        columnVisibility: state.columnVisibility,
        pagination: state.pagination,
        sorting: state.sorting,
        rowSelection: state.rowSelection
      })}
    >
      {({ columnFilters }) => {
        const rows = table.getRowModel().rows;
        if (!rows.length) {
          return (
            <DataTableEmptyState
              variant={getEmptyStateVariant(table, columnFilters.length > 0)}
              className={cn('rounded-2xl border border-border bg-card', styles.mobileOnly)}
            />
          );
        }

        return (
          <div
            data-slot='data-table-mobile-cards'
            className={cn('min-h-0 min-w-0 gap-3 pe-1', styles.cards)}
          >
            {rows.map((row) => {
              const cells = row.getVisibleCells();
              const actions = cells.find((cell) => cell.column.id === 'actions');
              const selection = cells.find((cell) => cell.column.id === 'select');
              const dataCells = cells.filter(
                (cell) => ![actions?.id, selection?.id].includes(cell.id)
              );
              const identity = dataCells[0];
              const details = dataCells.slice(1);

              return (
                <article
                  key={row.id}
                  className={cn(
                    'min-w-0 self-start overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-[translate,border-color,box-shadow] duration-300 ease-out motion-safe:hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md',
                    row.getIsSelected() && 'border-primary bg-primary/5'
                  )}
                >
                  <header className='flex min-h-14 min-w-0 items-center justify-between gap-3 border-b border-border bg-muted/35 px-4 py-3'>
                    <div className='min-w-0 flex-1'>
                      {identity ? (
                        <div className='flex min-w-0 items-center gap-2'>
                          <span
                            data-slot='mobile-card-primary-label'
                            className='shrink-0 text-[0.68rem] font-semibold tracking-wide text-muted-foreground uppercase'
                          >
                            {getMobileLabel(identity)}
                          </span>
                          <div
                            data-slot='mobile-card-primary-value'
                            className='min-w-0 truncate text-sm font-semibold text-foreground'
                          >
                            <FlexRender cell={identity} />
                          </div>
                        </div>
                      ) : null}
                    </div>
                    <div className='flex shrink-0 items-center gap-2'>
                      {selection ? <FlexRender cell={selection} /> : null}
                      {actions ? (
                        <div data-slot='mobile-card-actions'>
                          <FlexRender cell={actions} />
                        </div>
                      ) : null}
                    </div>
                  </header>
                  {details.length > 0 ? (
                    <dl className='min-w-0 divide-y divide-border/70 px-4'>
                      {details.map((cell) => (
                        <div
                          key={cell.id}
                          data-slot='mobile-card-field'
                          className='grid min-w-0 grid-cols-[minmax(5.5rem,38%)_minmax(0,1fr)] items-center gap-3 py-3 text-sm'
                        >
                          <dt className='text-muted-foreground break-words'>
                            {getMobileLabel(cell)}
                          </dt>
                          <dd className='min-w-0 break-words text-right font-medium text-foreground [&>*]:ms-auto'>
                            <FlexRender cell={cell} />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </article>
              );
            })}
          </div>
        );
      }}
    </table.Subscribe>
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
          className={cn(
            'overflow-hidden',
            pinned && 'bg-muted',
            header.column.id === 'actions' && 'pe-8 text-right'
          )}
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
  const rows = table.getRowModel().rows;

  if (!rows.length) {
    return (
      <table.Subscribe
        selector={(state) => ({
          columnFilters: state.columnFilters,
          columnVisibility: state.columnVisibility
        })}
      >
        {({ columnFilters }) => (
          <TableBody>
            <TableRow>
              <TableCell colSpan={table.getVisibleLeafColumns().length || 1} className='h-auto p-0'>
                <DataTableEmptyState
                  variant={getEmptyStateVariant(table, columnFilters.length > 0)}
                />
              </TableCell>
            </TableRow>
          </TableBody>
        )}
      </table.Subscribe>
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

function getEmptyStateVariant<TData extends RowData>(
  table: ReactTable<DataTableFeatures, TData, unknown>,
  hasActiveFilters: boolean
): DataTableEmptyStateVariant {
  return hasActiveFilters || table.getCoreRowModel().rows.length > 0 ? 'no-results' : 'no-data';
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
    <TableCell
      className={cn(getCellClassName(pinned), cell.column.id === 'actions' && 'pe-15 text-right')}
      style={getColumnPinningStyle(cell.column)}
    >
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
