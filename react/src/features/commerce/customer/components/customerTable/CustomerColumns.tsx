'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Avatar, AvatarFallback } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Customer } from '@services/api/customer/customerTypes';
import type { ColumnDef } from '@tanstack/react-table';
import { CustomerRowActions } from './CustomerRowActions';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
}

export function getCustomerColumns(t: Translate): ColumnDef<DataTableFeatures, Customer>[] {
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
            {getInitials(row.original.firstName, row.original.lastName)}
          </AvatarFallback>
        </Avatar>
      )
    },
    {
      id: 'name',
      accessorFn: (customer) => `${customer.firstName} ${customer.lastName}`,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.table.customer')} />
      ),
      cell: ({ row }) => (
        <div className='min-w-48'>
          <p className='truncate font-medium'>
            {row.original.firstName} {row.original.lastName}
          </p>
          <p className='text-muted-foreground truncate text-xs'>{row.original.email}</p>
        </div>
      ),
      enableColumnFilter: true,
      meta: {
        label: t('customer.table.customer'),
        placeholder: t('customer.table.search'),
        variant: 'text',
        icon: Icons.search
      }
    },
    {
      accessorKey: 'phone',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.phone')} />
      ),
      cell: ({ cell }) => <span className='whitespace-nowrap'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'company',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.company')} />
      ),
      cell: ({ row }) => (
        <div className='min-w-36'>
          <p className='truncate'>{row.original.company || '—'}</p>
          <p className='text-muted-foreground truncate text-xs'>
            {row.original.position || t('customer.table.noPosition')}
          </p>
        </div>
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
          {
            label: t('customer.status.active'),
            value: 'active',
            icon: Icons.circleCheck
          },
          {
            label: t('customer.status.inactive'),
            value: 'inactive',
            icon: Icons.xCircle
          }
        ]
      }
    },
    {
      accessorKey: 'verified',
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.table.verified')} />
      ),
      cell: ({ row }) => (
        <Badge variant={row.original.verified ? 'outline' : 'secondary'}>
          {row.original.verified ? t('customer.table.yes') : t('customer.table.no')}
        </Badge>
      )
    },
    {
      id: 'actions',
      header: t('customer.actions.title'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <CustomerRowActions customer={row.original} />
    }
  ];
}
