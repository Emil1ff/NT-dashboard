'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { Avatar, AvatarFallback, AvatarImage } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import type { User } from '@services/api/user/userTypes';
import type { ColumnDef } from '@tanstack/react-table';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { CellAction } from './UserActions';
import { getRoleLabel, getRoleOptions } from './UserOptions';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export interface UserListAccess {
  search: boolean;
  rowNumber: boolean;
  avatar: boolean;
  name: boolean;
  email: boolean;
  phone: boolean;
  role: boolean;
  status: boolean;
  actions: boolean;
}

function columnKey(column: ColumnDef<DataTableFeatures, User>): string {
  if ('accessorKey' in column && typeof column.accessorKey === 'string') return column.accessorKey;
  return column.id ?? '';
}

export function getUserColumns(
  t: Translate,
  roles: string[],
  access: UserListAccess
): ColumnDef<DataTableFeatures, User>[] {
  const columns: ColumnDef<DataTableFeatures, User>[] = [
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
          <AvatarImage src={row.original.avatarUrl} alt={row.original.first_name} />
          <AvatarFallback className='rounded-lg font-medium'>
            {row.original.first_name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      )
    },
    {
      id: 'name',
      accessorFn: (u) => `${u.first_name} ${u.last_name}`,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.firstName')} />
      ),
      cell: ({ row }) => (
        <span className='min-w-40 font-medium'>
          {row.original.first_name} {row.original.last_name}
        </span>
      ),
      enableColumnFilter: access.search,
      meta: access.search
        ? {
            label: t('user.listTitle'),
            placeholder: t('user.search'),
            variant: 'text',
            icon: Icons.search
          }
        : undefined
    },
    {
      id: 'email',
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.email')} />
      )
    },
    {
      id: 'phone',
      accessorKey: 'phone',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.phone')} />
      ),
      cell: ({ row }) => row.original.phone || '—'
    },
    {
      id: 'role',
      accessorKey: 'role',
      header: ({ column }) => <DataTableColumnHeader column={column} label={t('user.role')} />,
      cell: ({ row }) => getRoleLabel(row.original.role),
      enableSorting: false,
      enableColumnFilter: true,
      meta: { label: t('user.role'), variant: 'multiSelect', options: getRoleOptions(roles) }
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
          {t(
            row.original.status === 'active' ? 'customer.status.active' : 'customer.status.inactive'
          )}
        </Badge>
      ),
      enableColumnFilter: true,
      meta: {
        label: t('customer.field.status'),
        variant: 'select',
        options: [
          { label: t('customer.status.active'), value: 'active' },
          { label: t('customer.status.inactive'), value: 'inactive' }
        ]
      }
    },
    {
      id: 'actions',
      header: t('user.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => <CellAction data={row.original} />
    }
  ];

  const visible = new Set([
    ...(access.rowNumber ? ['id'] : []),
    ...(access.avatar ? ['avatar'] : []),
    ...(access.name ? ['name'] : []),
    ...(access.email ? ['email'] : []),
    ...(access.phone ? ['phone'] : []),
    ...(access.role ? ['role'] : []),
    ...(access.status ? ['status'] : []),
    ...(access.actions ? ['actions'] : [])
  ]);

  return columns.filter((column) => visible.has(columnKey(column)));
}
