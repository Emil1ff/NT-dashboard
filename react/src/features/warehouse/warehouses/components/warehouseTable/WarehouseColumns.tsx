'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Badge } from '@shared/components/ui/Badge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Warehouse } from '@services/api/warehouse/warehouseTypes';
import type { ColumnDef } from '@tanstack/react-table';
import { WarehouseRowActions } from './WarehouseRowActions';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getWarehouseColumns(t: Translate): ColumnDef<DataTableFeatures, Warehouse>[] {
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
      id: 'barcodePreview',
      header: t('warehouse.field.barcode'),
      enableSorting: false,
      meta: { label: t('warehouse.field.barcode') },
      cell: ({ row }) => (
        <div className='flex min-w-24 items-center gap-2'>
          <Icons.barcode className='size-7' aria-hidden='true' />
          <span className='sr-only'>{row.original.barcode}</span>
        </div>
      )
    },
    {
      accessorKey: 'barcode',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.field.barcode')} />
      ),
      meta: { label: t('warehouse.field.barcode') },
      cell: ({ cell }) => <span className='font-mono tabular-nums'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.field.name')} />
      ),
      cell: ({ cell }) => <span className='min-w-52 font-medium'>{cell.getValue<string>()}</span>,
      enableColumnFilter: true,
      meta: {
        label: t('warehouse.field.name'),
        placeholder: t('warehouse.search'),
        variant: 'text',
        icon: Icons.search
      }
    },
    {
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.email')} />
      ),
      meta: { label: t('customer.field.email') },
      cell: ({ cell }) => <span className='min-w-48'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'phone',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.phone')} />
      ),
      meta: { label: t('customer.field.phone') },
      cell: ({ cell }) => (
        <span className='min-w-36 whitespace-nowrap tabular-nums'>
          {cell.getValue<string>() || '—'}
        </span>
      )
    },
    {
      accessorKey: 'company',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.company')} />
      ),
      meta: { label: t('customer.field.company') },
      cell: ({ cell }) => <span className='min-w-40'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'addressLine1',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.addressLine1')} />
      ),
      meta: { label: t('customer.field.addressLine1') },
      cell: ({ cell }) => <span className='block min-w-72'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'addressLine2',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.addressLine2')} />
      ),
      meta: { label: t('customer.field.addressLine2') },
      cell: ({ cell }) => <span className='block min-w-36'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'priority',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('warehouse.field.priority')} />
      ),
      meta: { label: t('warehouse.field.priority') },
      cell: ({ cell }) => <span className='tabular-nums'>{cell.getValue<number>()}</span>
    },
    {
      accessorKey: 'isMain',
      header: t('warehouse.field.isMain'),
      meta: { label: t('warehouse.field.isMain') },
      cell: ({ row }) => (
        <Badge variant={row.original.isMain ? 'default' : 'outline'}>
          {row.original.isMain ? t('customer.table.yes') : t('customer.table.no')}
        </Badge>
      )
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
          {row.original.status === 'active'
            ? t('customer.status.active')
            : t('customer.status.inactive')}
        </Badge>
      ),
      enableColumnFilter: true,
      meta: {
        label: t('customer.field.status'),
        variant: 'select',
        options: [
          { label: t('customer.status.active'), value: 'active', icon: Icons.circleCheck },
          { label: t('customer.status.inactive'), value: 'inactive', icon: Icons.xCircle }
        ]
      }
    },
    {
      id: 'actions',
      header: t('warehouse.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => <WarehouseRowActions warehouse={row.original} />
    }
  ];
}
