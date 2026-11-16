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
  ProductionPackage,
  ProductionResponse
} from '@services/api/production/productionTypes';

export function ProductionPackagesPage({ data }: { data: ProductionResponse<ProductionPackage> }) {
  const { t } = useI18n();
  return (
    <PageContainer pageTitle={t('production.package.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.package.title')}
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

function getColumns(t: Translate): ColumnDef<DataTableFeatures, ProductionPackage>[] {
  const column = (
    key: keyof ProductionPackage,
    label: string,
    variant?: 'text' | 'select'
  ): ColumnDef<DataTableFeatures, ProductionPackage> => ({
    accessorKey: key,
    header: ({ column }) => <DataTableColumnHeader column={column} label={label} />,
    enableColumnFilter: Boolean(variant),
    meta: {
      label,
      ...(variant === 'text'
        ? {
            placeholder: t('production.package.search'),
            variant: 'text' as const,
            icon: Icons.search
          }
        : {}),
      ...(variant === 'select'
        ? {
            variant: 'select' as const,
            options: [
              { label: t('production.status.draft'), value: 'draft' },
              { label: t('production.status.active'), value: 'active' },
              { label: t('production.status.completed'), value: 'completed' }
            ]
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
    column('code', t('production.field.code'), 'text'),
    column('trace', 'Trace'),
    column('productName', t('production.field.product')),
    column('batchOrder', t('production.field.batchOrder')),
    column('warehouse', t('production.field.warehouse')),
    column('quantity', t('production.field.quantity')),
    {
      ...column('status', t('production.field.status'), 'select'),
      cell: ({ row }) => (
        <Badge variant='secondary'>{t(`production.status.${row.original.status}`)}</Badge>
      )
    },
    column('label', t('production.field.label')),
    column('date', t('production.field.date')),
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
