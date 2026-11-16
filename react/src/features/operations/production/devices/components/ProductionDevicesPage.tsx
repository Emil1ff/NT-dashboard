'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type {
  ProductionDevice,
  ProductionResponse
} from '@services/api/production/productionTypes';

export function ProductionDevicesPage({ data }: { data: ProductionResponse<ProductionDevice> }) {
  const { t } = useI18n();
  return (
    <PageContainer pageTitle={t('production.device.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.device.title')}
          fillRows
          options={{
            data: data.items,
            columns: getColumns(t),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
        />
      </div>
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(t: Translate): ColumnDef<DataTableFeatures, ProductionDevice>[] {
  const column = (
    key: keyof ProductionDevice,
    label: string,
    searchable = false
  ): ColumnDef<DataTableFeatures, ProductionDevice> => ({
    accessorKey: key,
    header: ({ column }) => <DataTableColumnHeader column={column} label={label} />,
    enableColumnFilter: searchable,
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
      cell: ({ row }) => (
        <Badge variant='secondary'>{t(`production.status.${row.original.status}`)}</Badge>
      )
    },
    column('performance', t('production.field.performance')),
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: () => (
        <Button variant='outline' size='icon' aria-label={t('customer.actions.openMenu')}>
          <Icons.ellipsis className='size-4' />
        </Button>
      )
    }
  ];
}
