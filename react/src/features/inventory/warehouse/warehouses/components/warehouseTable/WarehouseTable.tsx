'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchWarehouseData,
  selectWarehouseError,
  selectWarehouseListStatus,
  selectWarehouses
} from '@core/store/slices/warehouseSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Warehouse } from '@services/api/warehouse/warehouseTypes';
import { WarehouseFormDialog } from '../WarehouseFormDialog';
import { getWarehouseColumns } from './WarehouseColumns';
import { WarehouseDeleteDialog } from './WarehouseDeleteDialog';
import { WarehouseTableActions } from './WarehouseTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function WarehouseTable() {
  const warehouses = useAppSelector(selectWarehouses);
  const status = useAppSelector(selectWarehouseListStatus);
  const error = useAppSelector(selectWarehouseError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const columns = useMemo(
    () =>
      getWarehouseColumns(t).filter(
        (column) => column.id !== 'actions' || can('warehouses.fields.list_actions.view')
      ),
    [can, t]
  );

  return (
    <>
      <DataListTable<Warehouse>
        ariaLabel={t('warehouse.listTitle')}
        fillRows
        loading={status === 'idle' || status === 'loading'}
        error={status === 'failed' ? (error ?? t('common.error')) : ''}
        onRetry={() => void dispatch(fetchWarehouseData())}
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
      {can('warehouse_create_edit.create') || can('warehouse_create_edit.update') ? (
        <WarehouseFormDialog />
      ) : null}
      {can('warehouses.delete') ? <WarehouseDeleteDialog /> : null}
    </>
  );
}
