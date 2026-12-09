'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import PageContainer from '@core/layout/PageContainer';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useListRequest } from '@shared/hooks/useListRequest';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { SalesReturnDetailAction } from '../../components/SalesReturnDetailAction';
import {
  SalesReturnCreateDialog,
  SalesReturnCreateTrigger
} from '../../components/SalesReturnCreateDialog';
import { getSalesReturns } from '@services/api/salesReturn/salesReturnApi';
import type {
  SalesReturnPageKind,
  SalesReturnRecord
} from '@services/api/salesReturn/salesReturnTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const pageCopy: Record<SalesReturnPageKind, { title: TranslationKey; fileName: string }> = {
  list: { title: 'salesReturns.list.title', fileName: 'sales-returns' },
  requests: { title: 'salesReturns.requests.title', fileName: 'sales-return-requests' }
};

// page-convention: interaction-form for filtering the return list.
export function SalesReturnsListPage({ kind = 'list' }: { kind?: SalesReturnPageKind }) {
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const { selectedBranch } = usePosBranch();
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [pageSize] = useQueryState('perPage', parseAsInteger.withDefault(10));
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const canList = canNavigate(kind === 'requests' ? 'sale_return.approve' : 'sale_return.view');
  const canCreate =
    kind === 'list' && canNavigate('sale_return.create') && can('sales_return_create_edit.create');
  const canSearch =
    canList && can(kind === 'requests' ? 'sales_return_requests.search' : 'sales_returns.search');
  const invoiceSearch = canSearch ? search : '';
  const columns = getColumns(t, kind, reload).map((column) =>
    'accessorKey' in column &&
    ['invoiceNumber', 'date', 'status'].includes(String(column.accessorKey))
      ? column
      : { ...column, enableSorting: false }
  );
  const { query: tableQuery } = useListRequest(columns, 10);
  function reload() {
    void returns.refetch();
  }
  const returns = useQuery({
    queryKey: ['sales-returns', selectedBranch.id, kind, page, pageSize, invoiceSearch, tableQuery],
    queryFn: ({ signal }) =>
      getSalesReturns(kind, Math.max(1, page), pageSize, invoiceSearch, signal, tableQuery),
    enabled: canList
  });

  async function refresh() {
    const response = await returns.refetch();
    if (response.isSuccess) toast.success(t('salesReturns.refreshed'));
  }

  const toolbarReady = canList && !returns.isPending && !returns.isError;
  const pageContent = (
    <PageContainer
      access={canList || canCreate}
      pageTitle={t(canList ? pageCopy[kind].title : 'navigation.Satış Qaytarma')}
      scrollMode='contained'
      pageHeaderAction={
        (canSearch || (canCreate && !toolbarReady)) && (
          <div className='flex flex-wrap items-center gap-2'>
            {canSearch && (
              <form
                className='flex gap-2'
                onSubmit={(event) => {
                  event.preventDefault();
                  setSearch(filter.trim());
                  void setPage(1);
                }}
              >
                <Input
                  aria-label={t('salesReturns.invoiceNumber')}
                  placeholder={t('salesReturns.invoiceNumber')}
                  inputMode='numeric'
                  pattern='[0-9]*'
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                />
                <Button type='submit' variant='outline'>
                  {t('returnFlow.search')}
                </Button>
              </form>
            )}
            {canCreate && !toolbarReady && <SalesReturnCreateTrigger />}
          </div>
        )
      }
    >
      {canList && (
        <div className='flex min-h-0 flex-1 flex-col'>
          <DataListTable<SalesReturnRecord, Omit<SalesReturnTableActionsProps, 'table'>>
            key={kind}
            ariaLabel={t(pageCopy[kind].title)}
            fillRows
            loading={returns.isPending}
            error={returns.error?.message}
            onRetry={() => void returns.refetch()}
            options={{
              data: returns.data?.items ?? [],
              columns,
              mode: 'server',
              pageCount: returns.data?.lastPage ?? 1,
              shallow: true,
              debounceMs: 300,
              initialState: {
                pagination: { pageIndex: 0, pageSize },
                columnPinning: { start: [], end: ['actions'] }
              }
            }}
            actionComponent={SalesReturnTableActions}
            actionProps={{ kind, showCreate: canCreate, onRefresh: refresh }}
          />
        </div>
      )}
    </PageContainer>
  );

  return canCreate ? <SalesReturnCreateDialog>{pageContent}</SalesReturnCreateDialog> : pageContent;
}

function getColumns(
  t: Translate,
  kind: SalesReturnPageKind,
  onChanged: () => void
): ColumnDef<DataTableFeatures, SalesReturnRecord>[] {
  const columns: ColumnDef<DataTableFeatures, SalesReturnRecord>[] = [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      accessorKey: 'invoiceNumber',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.invoiceNumber')} />
      ),
      enableColumnFilter: false,
      meta: {
        label: t('salesReturns.invoiceNumber'),
        placeholder: t('salesReturns.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'customerName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.customerName')} />
      ),
      meta: { label: t('salesReturns.customerName') }
    }
  ];

  if (kind === 'requests') {
    columns.push({
      accessorKey: 'returnWarehouse',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.returnWarehouse')} />
      ),
      meta: { label: t('salesReturns.returnWarehouse') }
    });
  }

  columns.push(
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.date')} />
      ),
      meta: { label: t('salesReturns.date') },
      cell: ({ cell }) => cell.getValue<string>() || '—'
    },
    {
      accessorKey: 'totalProducts',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.totalProducts')} />
      ),
      meta: { label: t('salesReturns.totalProducts') },
      cell: ({ row }) => <span className='tabular-nums'>{row.original.totalProducts ?? '—'}</span>
    }
  );

  if (kind === 'requests') {
    columns.push(
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} label={t('customer.field.status')} />
        ),
        meta: { label: t('customer.field.status') },
        cell: ({ row }) => <ReturnStatusBadge status={row.original.status} />
      },
      {
        accessorKey: 'deliveryStatus',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} label={t('salesReturns.deliveryStatus')} />
        ),
        meta: { label: t('salesReturns.deliveryStatus') },
        cell: ({ row }) => <DeliveryStatusBadge status={row.original.deliveryStatus} />
      }
    );
  }

  columns.push({
    id: 'actions',
    header: t('product.action.actions'),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <SalesReturnDetailAction item={row.original} kind={kind} onChanged={onChanged} />
    )
  });

  return columns;
}

function ReturnStatusBadge({ status }: { status: SalesReturnRecord['status'] }) {
  const { t } = useI18n();
  if (!status) return <span className='text-muted-foreground'>—</span>;
  const labels = {
    pending: 'salesReturns.status.pending',
    approved: 'salesReturns.status.approved',
    rejected: 'salesReturns.status.rejected'
  } as const;
  return (
    <Badge
      variant={
        status === 'approved' ? 'default' : status === 'rejected' ? 'destructive' : 'secondary'
      }
    >
      {t(labels[status])}
    </Badge>
  );
}

function DeliveryStatusBadge({ status }: { status: SalesReturnRecord['deliveryStatus'] }) {
  const { t } = useI18n();
  if (!status) return <span className='text-muted-foreground'>—</span>;
  return (
    <Badge variant={status === 'received' ? 'default' : 'secondary'}>
      {t(
        status === 'received' ? 'salesReturns.delivery.received' : 'salesReturns.delivery.pending'
      )}
    </Badge>
  );
}

interface SalesReturnTableActionsProps {
  table: ReactTable<DataTableFeatures, SalesReturnRecord, unknown>;
  kind: SalesReturnPageKind;
  showCreate: boolean;
  onRefresh: () => void;
}

function SalesReturnTableActions({
  table,
  kind,
  showCreate,
  onRefresh
}: SalesReturnTableActionsProps) {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const module = kind === 'requests' ? 'sales_return_requests' : 'sales_returns';
  const formats = (['csv', 'excel', 'pdf', 'print'] as const).filter((format) =>
    can(`${module}.${format}`)
  );
  const exportColumns: DataTableExportColumn<SalesReturnRecord>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('salesReturns.invoiceNumber'), getValue: (item) => item.invoiceNumber },
    { label: t('salesReturns.customerName'), getValue: (item) => item.customerName },
    ...(kind === 'requests'
      ? [
          {
            label: t('salesReturns.returnWarehouse'),
            getValue: (item: SalesReturnRecord) => item.returnWarehouse ?? ''
          }
        ]
      : []),
    { label: t('salesReturns.date'), getValue: (item) => item.date },
    { label: t('salesReturns.totalProducts'), getValue: (item) => item.totalProducts ?? '' },
    ...(kind === 'requests'
      ? [
          {
            label: t('customer.field.status'),
            getValue: (item: SalesReturnRecord) => item.status ?? ''
          },
          {
            label: t('salesReturns.deliveryStatus'),
            getValue: (item: SalesReturnRecord) => item.deliveryStatus ?? ''
          }
        ]
      : [])
  ];

  return (
    <DataTableActionGroup>
      {showCreate && <SalesReturnCreateTrigger />}
      <DataTableExportButtons<SalesReturnRecord>
        table={table}
        columns={exportColumns}
        fileName={pageCopy[kind].fileName}
        title={t(pageCopy[kind].title)}
        locale={locale}
        formats={formats}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
      {can(`${module}.reload`) && (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      )}
    </DataTableActionGroup>
  );
}
