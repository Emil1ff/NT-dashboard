'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { getProductionDevices } from '@services/api/production/productionApi';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Button } from '@shared/components/ui/Button';
import { ProductionStatusBadge } from '../../components/ProductionStatusBadge';
import { ProductionDeviceDialog } from './ProductionDeviceDialog';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { ProductionDevice } from '@services/api/production/productionTypes';

export function ProductionDevicesPage() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<number>();
  const columns = getColumns(t, setSelectedId);
  const list = useServerList(
    ['production', 'devices'],
    columns,
    getProductionDevices,
    (data) => data.total
  );

  return (
    <PageContainer pageTitle={t('production.device.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.device.title')}
          fillRows
          loading={list.loading}
          error={list.error}
          onRetry={() => void list.refresh().catch(() => undefined)}
          options={{
            data: list.data?.items ?? [],
            columns,
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
        />
      </div>
      {selectedId !== undefined && (
        <ProductionDeviceDialog
          key={selectedId}
          id={selectedId}
          onClose={() => setSelectedId(undefined)}
          onUpdated={() => void list.refresh().catch(() => undefined)}
        />
      )}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(
  t: Translate,
  open: (id: number) => void
): ColumnDef<DataTableFeatures, ProductionDevice>[] {
  const column = (
    key: keyof ProductionDevice,
    label: string,
    searchable = false
  ): ColumnDef<DataTableFeatures, ProductionDevice> => ({
    accessorKey: key,
    header: ({ column }) => <DataTableColumnHeader column={column} label={label} />,
    enableColumnFilter: searchable,
    enableSorting: key !== 'workshop',
    meta: {
      label,
      ...(searchable
        ? {
            placeholder: t('production.device.search'),
            variant: 'text' as const,
            icon: Icons.search
          }
        : {})
    }
  });
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    column('code', t('production.field.code'), true),
    column('device', t('production.field.device')),
    column('workshop', t('production.field.workshop')),
    column('identity', t('production.field.identity')),
    {
      ...column('status', t('production.field.status')),
      cell: ({ row }) => <ProductionStatusBadge status={row.original.status} />
    },
    column('performance', t('production.field.performance')),
    {
      id: 'actions',
      header: t('customer.actions.title'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <Button size='sm' variant='outline' onClick={() => open(row.original.id)}>
          <Icons.eye data-icon='inline-start' />
          {t('customer.actions.view')}
        </Button>
      )
    }
  ];
}
