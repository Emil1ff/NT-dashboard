'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Badge } from '@shared/components/ui/Badge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { WarehouseTransfer } from '@services/api/warehouse/warehouseTypes';
import type { ColumnDef } from '@tanstack/react-table';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getWarehouseTransferColumns(
  t: Translate
): ColumnDef<DataTableFeatures, WarehouseTransfer>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.date')} />
      )
    },
    {
      accessorKey: 'type',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.type')} />
      )
    },
    {
      accessorKey: 'sourceWarehouse',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.source')} />
      )
    },
    {
      accessorKey: 'destinationWarehouse',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.destination')} />
      )
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      cell: ({ cell }) => <Badge variant='secondary'>{cell.getValue<string>()}</Badge>
    },
    {
      accessorKey: 'createdBy',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.createdBy')} />
      )
    },
    {
      id: 'actions',
      header: t('warehouse.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: () => <span className='text-muted-foreground'>—</span>
    }
  ];
}
