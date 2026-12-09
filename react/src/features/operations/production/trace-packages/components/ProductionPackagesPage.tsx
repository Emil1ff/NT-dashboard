'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { getProductionPackages } from '@services/api/production/productionApi';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Button } from '@shared/components/ui/Button';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { ProductionStatusBadge } from '../../components/ProductionStatusBadge';
import { ProductionPackageDialog, ProductionTraceDialog } from './ProductionPackageDialog';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { ProductionPackage } from '@services/api/production/productionTypes';

export function ProductionPackagesPage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const [inspection, setInspection] = useState<{ packageId: number } | { token?: string }>();
  const canTrace = can('production_integration.fields.trace_token.view');
  const columns = getColumns(
    t,
    (packageId) => setInspection({ packageId }),
    canTrace ? (token) => setInspection({ token }) : undefined
  );
  const list = useServerList(
    ['production', 'trace-packages'],
    columns,
    getProductionPackages,
    (data) => data.total
  );

  return (
    <PageContainer pageTitle={t('production.package.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.package.title')}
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
          actionComponent={PackageActions}
          actionProps={{ onTrace: canTrace ? () => setInspection({}) : undefined }}
        />
      </div>
      {inspection &&
        ('packageId' in inspection ? (
          <ProductionPackageDialog
            key={inspection.packageId}
            id={inspection.packageId}
            onClose={() => setInspection(undefined)}
            onTrace={(token) => setInspection({ token })}
            onUpdated={() => void list.refresh().catch(() => undefined)}
          />
        ) : (
          <ProductionTraceDialog
            key={inspection.token ?? 'search'}
            token={inspection.token}
            onClose={() => setInspection(undefined)}
            onPackage={(packageId) => setInspection({ packageId })}
          />
        ))}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(
  t: Translate,
  open: (id: number) => void,
  trace?: (token: string) => void
): ColumnDef<DataTableFeatures, ProductionPackage>[] {
  const column = (
    key: keyof ProductionPackage,
    label: string,
    variant?: 'text'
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
    {
      ...column('trace', t('production.field.trace'), trace ? 'text' : undefined),
      cell: ({ row }) =>
        row.original.trace && trace ? (
          <Button type='button' variant='link' size='sm' onClick={() => trace(row.original.trace)}>
            {row.original.trace}
          </Button>
        ) : (
          row.original.trace || '—'
        )
    },
    column('productName', t('production.field.product')),
    column('batchOrder', t('production.field.batchOrder')),
    column('warehouse', t('production.field.warehouse')),
    column('quantity', t('production.field.quantity')),
    {
      ...column('status', t('production.field.status'), 'text'),
      cell: ({ row }) => <ProductionStatusBadge status={row.original.status} />
    },
    column('label', t('production.field.label')),
    column('date', t('production.field.date')),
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

function PackageActions({ onTrace }: { onTrace?: () => void }) {
  const { t } = useI18n();
  if (!onTrace) return null;
  return (
    <DataTableActionGroup>
      <Button type='button' variant='outline' onClick={onTrace}>
        <Icons.search data-icon='inline-start' />
        {t('production.trace.open')}
      </Button>
    </DataTableActionGroup>
  );
}
