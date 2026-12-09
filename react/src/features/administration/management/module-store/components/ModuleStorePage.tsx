'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import {
  getModuleStorePage,
  type ModuleStoreEntry
} from '@services/api/management/module-store/moduleStoreApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { ModuleStoreDetailsDialog } from './ModuleStoreDetailsDialog';

export function ModuleStorePage() {
  const { t, locale } = useI18n();
  const [selected, setSelected] = useState<ModuleStoreEntry>();
  const columns = moduleStoreColumns(t, setSelected);
  const list = useServerList(
    ['module-store', locale],
    columns,
    getModuleStorePage,
    (data) => data.meta.total
  );

  return (
    <PageContainer pageTitle={t('moduleStore.title')} scrollMode='contained'>
      <DataListTable
        fillRows
        ariaLabel={t('moduleStore.title')}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        options={{
          data: list.data?.data ?? [],
          columns,
          mode: 'server',
          pageCount: list.pageCount,
          getRowId: (entry) => entry.key,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
      />
      {selected && (
        <ModuleStoreDetailsDialog
          entry={selected}
          onClose={() => setSelected(undefined)}
          onRequested={() => {
            setSelected(undefined);
            void list.refresh().catch(() => undefined);
          }}
        />
      )}
    </PageContainer>
  );
}

function moduleStoreColumns(
  t: (key: TranslationKey) => string,
  onSelected: (entry: ModuleStoreEntry) => void
): ColumnDef<DataTableFeatures, ModuleStoreEntry>[] {
  const statuses = ['pending', 'contacted', 'payment_confirmed', 'approved', 'rejected'] as const;
  return [
    {
      accessorKey: 'key',
      header: 'ID',
      enableHiding: false,
      enableSorting: false
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('management.table.name')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('management.table.name'), placeholder: t('common.search'), variant: 'text' },
      cell: ({ row }) => (
        <div className='space-y-1'>
          <p className='font-medium'>{row.original.name}</p>
          {row.original.summary && (
            <p className='max-w-96 whitespace-normal text-sm text-muted-foreground'>
              {row.original.summary}
            </p>
          )}
        </div>
      )
    },
    {
      accessorKey: 'price_label',
      header: t('moduleStore.price'),
      enableSorting: false,
      cell: ({ row }) =>
        [row.original.price_label, row.original.period_label].filter(Boolean).join(' · ') || '—'
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('moduleStore.status')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('moduleStore.status'),
        variant: 'select',
        options: statuses.map((value) => ({ value, label: t(`moduleStore.${value}`) }))
      },
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'approved' ? 'default' : 'secondary'}>
          {t(`moduleStore.${row.original.status ?? 'available'}`)}
        </Badge>
      )
    },
    {
      id: 'actions',
      header: t('management.table.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <Button variant='outline' size='sm' onClick={() => onSelected(row.original)}>
          {t('customer.actions.view')}
        </Button>
      )
    }
  ];
}
