'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Avatar, AvatarFallback } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Supplier } from '@services/api/supplier/supplierTypes';
import type { ColumnDef } from '@tanstack/react-table';
import { SupplierRowActions } from './SupplierRowActions';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

function initials(firstName: string, lastName: string) {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
}

export function getSupplierColumns(
  t: Translate,
  canSearch: boolean
): ColumnDef<DataTableFeatures, Supplier>[] {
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
      id: 'avatar',
      header: t('customer.field.avatar'),
      enableSorting: false,
      cell: ({ row }) => (
        <Avatar className='rounded-lg'>
          <AvatarFallback className='rounded-lg font-medium'>
            {initials(row.original.firstName, row.original.lastName)}
          </AvatarFallback>
        </Avatar>
      )
    },
    {
      accessorKey: 'firstName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.firstName')} />
      ),
      cell: ({ cell }) => <span className='min-w-32 font-medium'>{cell.getValue<string>()}</span>,
      enableColumnFilter: canSearch,
      meta: {
        label: t('customer.field.firstName'),
        placeholder: t('supplier.search'),
        variant: 'text',
        icon: Icons.search
      }
    },
    {
      accessorKey: 'lastName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.lastName')} />
      ),
      cell: ({ cell }) => <span className='min-w-32'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.email')} />
      ),
      cell: ({ cell }) => <span className='min-w-52'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'phone',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.phone')} />
      ),
      cell: ({ cell }) => (
        <span className='min-w-36 whitespace-nowrap tabular-nums'>{cell.getValue<string>()}</span>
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
      enableColumnFilter: canSearch,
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
      header: t('supplier.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <SupplierRowActions supplier={row.original} />
    }
  ];
}
