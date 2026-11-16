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
import type { ProductionBatch, ProductionResponse } from '@services/api/production/productionTypes';

export function ProductionBatchesPage({ data }: { data: ProductionResponse<ProductionBatch> }) {
  const { t } = useI18n();
  return (
    <PageContainer pageTitle={t('production.batch.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.batch.title')}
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

function getColumns(t: Translate): ColumnDef<DataTableFeatures, ProductionBatch>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    textColumn('code', t('production.field.code'), t('production.batch.search')),
    textColumn('productName', t('production.field.product')),
    textColumn('warehouse', t('production.field.warehouse')),
    {
      ...textColumn('status', t('production.field.status')),
      cell: ({ row }) => (
        <Badge variant='secondary'>{t(`production.status.${row.original.status}`)}</Badge>
      )
    },
    textColumn('quantities', t('production.field.quantities')),
    textColumn('operatorDevice', t('production.field.operatorDevice')),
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

function textColumn(
  key: keyof ProductionBatch,
  label: string,
  searchPlaceholder?: string
): ColumnDef<DataTableFeatures, ProductionBatch> {
  return {
    accessorKey: key,
    header: ({ column }) => <DataTableColumnHeader column={column} label={label} />,
    enableColumnFilter: Boolean(searchPlaceholder),
    meta: {
      label,
      ...(searchPlaceholder
        ? { placeholder: searchPlaceholder, variant: 'text' as const, icon: Icons.search }
        : {})
    }
  };
}
