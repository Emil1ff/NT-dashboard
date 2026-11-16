'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { getSalesReturns } from '@services/api/salesReturn/salesReturnApi';
import type {
  SalesReturnPageKind,
  SalesReturnRecord,
  SalesReturnResponse
} from '@services/api/salesReturn/salesReturnTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const pageCopy: Record<SalesReturnPageKind, { title: TranslationKey; fileName: string }> = {
  list: { title: 'salesReturns.list.title', fileName: 'sales-returns' },
  requests: { title: 'salesReturns.requests.title', fileName: 'sales-return-requests' }
};

export function SalesReturnRequestsPage({ data }: { data: SalesReturnResponse }) {
  const kind = 'requests' as const;
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);

  async function refresh() {
    const response = await getSalesReturns(kind);
    setItems(response.items);
    toast.success(t('salesReturns.refreshed'));
  }

  return (
    <PageContainer pageTitle={t(pageCopy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<SalesReturnRecord, Omit<SalesReturnTableActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(pageCopy[kind].title)}
          fillRows
          options={{
            data: items,
            columns: getColumns(t, kind),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 10 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={SalesReturnTableActions}
          actionProps={{ kind, onRefresh: refresh }}
        />
      </div>
    </PageContainer>
  );
}

function getColumns(
  t: Translate,
  kind: SalesReturnPageKind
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
      enableColumnFilter: true,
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
      cell: ({ cell }) => <span className='tabular-nums'>{cell.getValue<number>()}</span>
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
    cell: ({ row }) => <SalesReturnRowActions item={row.original} />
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

function SalesReturnRowActions({ item }: { item: SalesReturnRecord }) {
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        <DropdownMenuItem
          onClick={() => toast.info(t('salesReturns.details', { invoice: item.invoiceNumber }))}
        >
          <Icons.eye className='mr-2 size-4' />
          {t('customer.actions.view')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface SalesReturnTableActionsProps {
  table: ReactTable<DataTableFeatures, SalesReturnRecord, unknown>;
  kind: SalesReturnPageKind;
  onRefresh: () => void;
}

function SalesReturnTableActions({ table, kind, onRefresh }: SalesReturnTableActionsProps) {
  const { locale, t } = useI18n();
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
    { label: t('salesReturns.totalProducts'), getValue: (item) => item.totalProducts },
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
      <DataTableExportButtons<SalesReturnRecord>
        table={table}
        columns={exportColumns}
        fileName={pageCopy[kind].fileName}
        title={t(pageCopy[kind].title)}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
