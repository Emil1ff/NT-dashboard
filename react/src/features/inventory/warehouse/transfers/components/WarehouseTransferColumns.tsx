'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  warehouseTransferKinds,
  warehouseTransferStatuses,
  type WarehouseTransfer
} from '@services/api/warehouse/transfers/warehouseTransferTypes';
import type { ColumnDef } from '@tanstack/react-table';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getWarehouseTransferColumns(
  t: Translate,
  canViewDetails: boolean,
  onView: (id: number) => void
): ColumnDef<DataTableFeatures, WarehouseTransfer>[] {
  const identity: ColumnDef<DataTableFeatures, WarehouseTransfer> = {
    accessorKey: 'id',
    header: ({ column }) => <DataTableColumnHeader column={column} label='ID' />,
    enableHiding: false,
    enableColumnFilter: true,
    meta: { label: 'ID', variant: 'number', placeholder: 'ID' }
  };

  if (!canViewDetails) return [identity];

  return [
    identity,
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.date')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('warehouse.transfer.date'), variant: 'dateRange' }
    },
    {
      accessorKey: 'type',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.transfer.type')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('warehouse.transfer.type'),
        variant: 'select',
        options: warehouseTransferKinds.map((value) => ({
          value,
          label: t(`warehouse.transfer.kind.${value}`)
        }))
      },
      cell: ({ row }) => row.original.type && t(`warehouse.transfer.kind.${row.original.type}`)
    },
    {
      accessorKey: 'sourceWarehouse',
      enableSorting: false,
      header: t('warehouse.transfer.source')
    },
    {
      accessorKey: 'destinationWarehouse',
      enableSorting: false,
      header: t('warehouse.transfer.destination')
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('customer.field.status'),
        variant: 'select',
        options: warehouseTransferStatuses.map((value) => ({
          value,
          label: t(`warehouse.transfer.status.${value}`)
        }))
      },
      cell: ({ row }) =>
        row.original.status && (
          <Badge variant={row.original.status === 'confirmed' ? 'default' : 'secondary'}>
            {t(`warehouse.transfer.status.${row.original.status}`)}
          </Badge>
        )
    },
    {
      accessorKey: 'createdBy',
      enableSorting: false,
      header: t('warehouse.transfer.createdBy')
    },
    {
      id: 'actions',
      header: t('warehouse.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) =>
        row.original.canView ? (
          <Button
            type='button'
            size='icon-sm'
            variant='outline'
            aria-label={t('warehouse.transfer.view', { id: row.original.id })}
            onClick={() => onView(row.original.id)}
          >
            <Icons.eye aria-hidden='true' />
          </Button>
        ) : null
    }
  ];
}
