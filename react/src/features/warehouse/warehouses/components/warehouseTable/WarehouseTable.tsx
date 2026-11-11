'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectWarehouses } from '@core/store/slices/warehouseSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Warehouse } from '@services/api/warehouse/warehouseTypes';
import { WarehouseFormDialog } from '../WarehouseFormDialog';
import { getWarehouseColumns } from './WarehouseColumns';
import { WarehouseDeleteDialog } from './WarehouseDeleteDialog';
import { WarehouseTableActions } from './WarehouseTableActions';

export function WarehouseTable() {
  const warehouses = useAppSelector(selectWarehouses);
  const { t } = useI18n();
  const columns = useMemo(() => getWarehouseColumns(t), [t]);

  return (
    <>
      <DataListTable<Warehouse>
        ariaLabel={t('warehouse.listTitle')}
        fillRows
        options={{
          data: warehouses,
          columns,
          mode: 'client',
          shallow: true,
          debounceMs: 300,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
        actionComponent={WarehouseTableActions}
      />
      <WarehouseFormDialog />
      <WarehouseDeleteDialog />
    </>
  );
}
