'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import type { ProductionHistoryRow } from '@services/api/production/productionTypes';
import {
  confirmProductionMaintenance,
  getProductionMaintenance
} from '@services/api/production/productionApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  productionFieldLabel,
  ProductionRequestButton,
  ProductionValue
} from '../../components/ProductionInspection';

const fields = [
  ['code', 'production_integration.fields.maintenance_code.view', 'text'],
  ['device', 'production_integration.fields.maintenance_device.view', undefined],
  ['maintenanceType', 'production_integration.fields.maintenance_status.view', 'text'],
  ['status', 'production_integration.fields.maintenance_status.view', 'text'],
  ['hours', 'production_integration.fields.maintenance_performance.view', 'number'],
  ['totalProduced', 'production_integration.fields.maintenance_performance.view', 'number'],
  ['cycles', 'production_integration.fields.maintenance_performance.view', 'number'],
  ['cost', 'production_integration.fields.maintenance_cost.view', 'number'],
  ['notes', 'production_integration.fields.maintenance_notes.view', 'text'],
  ['performedAt', 'production_integration.fields.maintenance_dates.view', 'dateRange']
] as const;

export function ProductionMaintenancePage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const columns = maintenanceColumns(t, can, () => void list.refresh().catch(() => undefined));
  const list = useServerList(
    ['production', 'maintenance'],
    columns,
    getProductionMaintenance,
    (data) => data.total
  );

  return (
    <PageContainer pageTitle={t('production.maintenance.title')} scrollMode='contained'>
      <DataListTable<ProductionHistoryRow>
        ariaLabel={t('production.maintenance.title')}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        fillRows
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
    </PageContainer>
  );
}

function maintenanceColumns(
  t: ReturnType<typeof useI18n>['t'],
  can: ReturnType<typeof useAccess>['can'],
  onSuccess: () => void
): ColumnDef<DataTableFeatures, ProductionHistoryRow>[] {
  const columns: ColumnDef<DataTableFeatures, ProductionHistoryRow>[] = [
    { accessorKey: 'id', header: 'ID', enableSorting: false, enableHiding: false },
    ...fields
      .filter(([, permission]) => can(permission))
      .map(
        ([name, , variant]) =>
          ({
            accessorKey: name,
            header: ({ column }) => (
              <DataTableColumnHeader column={column} label={productionFieldLabel(name, t)} />
            ),
            enableSorting: name !== 'device',
            enableColumnFilter: Boolean(variant),
            meta: { label: productionFieldLabel(name, t), variant },
            cell: ({ row }) => <ProductionValue field={name} value={row.original[name]} />
          }) satisfies ColumnDef<DataTableFeatures, ProductionHistoryRow>
      )
  ];
  if (can('production_integration.maintenance.confirm')) {
    columns.push({
      id: 'actions',
      header: t('customer.actions.title'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ProductionRequestButton
          label={t('production.action.confirm')}
          request={() => confirmProductionMaintenance(row.original.id)}
          onSuccess={onSuccess}
        />
      )
    });
  }
  return columns;
}
