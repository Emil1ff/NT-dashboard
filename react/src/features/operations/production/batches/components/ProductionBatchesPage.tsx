'use client';

import { useState } from 'react';
import { useAccess } from '@core/access/AccessProvider';
import { ProductionOrderBatchDetailDialog } from '../../components/ProductionOrderBatchDetailDialog';
import type { ColumnDef } from '@tanstack/react-table';
import { ProductionActionMenu } from '../../components/ProductionActionItem';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { getProductionBatches } from '@services/api/production/productionApi';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { ProductionStatusBadge } from '../../components/ProductionStatusBadge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { ProductionBatch } from '@services/api/production/productionTypes';

export function ProductionBatchesPage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const [detailId, setDetailId] = useState<number | null>(null);
  const columns = getColumns(t, can, () => void list.refresh().catch(() => undefined), setDetailId);
  const list = useServerList(
    ['production', 'batches'],
    columns,
    getProductionBatches,
    (data) => data.total
  );

  return (
    <PageContainer pageTitle={t('production.batch.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.batch.title')}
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
      {detailId !== null && (
        <ProductionOrderBatchDetailDialog
          kind='batches'
          id={detailId}
          onClose={() => setDetailId(null)}
        />
      )}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(
  t: Translate,
  can: ReturnType<typeof useAccess>['can'],
  onUpdated: () => void,
  onView: (id: number) => void
): ColumnDef<DataTableFeatures, ProductionBatch>[] {
  const permissions = {
    code: 'production_integration.fields.batch_code.view',
    productName: 'production_integration.fields.batch_product.view',
    warehouse: 'production_integration.fields.batch_warehouse.view',
    status: 'production_integration.fields.batch_status.view',
    quantities: 'production_integration.fields.batch_quantities.view',
    operatorDevice: 'production_integration.fields.batch_operator_device.view'
  } as const;
  const columns: ColumnDef<DataTableFeatures, ProductionBatch>[] = [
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
      cell: ({ row }) => <ProductionStatusBadge status={row.original.status} />
    },
    textColumn('quantities', t('production.field.quantities')),
    textColumn('operatorDevice', t('production.field.operatorDevice')),
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <ProductionActionMenu
          kind='batches'
          id={row.original.id}
          label={row.original.code}
          onUpdated={onUpdated}
          onView={() => onView(row.original.id)}
        />
      )
    }
  ];
  return columns.filter((definition) => {
    if (!('accessorKey' in definition)) return true;
    const permission = permissions[definition.accessorKey as keyof typeof permissions];
    return permission === undefined || can(permission);
  });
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
