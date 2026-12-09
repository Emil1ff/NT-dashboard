'use client';

import { useEffect, useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  hydrateWarehouseData,
  selectWarehouseListRevision
} from '@core/store/slices/warehouseSlice';
import { useServerList } from '@shared/hooks/useServerList';
import { getWarehouses } from '@services/api/warehouse/warehouseApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Warehouse } from '@services/api/warehouse/warehouseTypes';
import { WarehouseFormDialog } from '../WarehouseFormDialog';
import { getWarehouseColumns } from './WarehouseColumns';
import { WarehouseDeleteDialog } from './WarehouseDeleteDialog';
import { WarehouseTableActions } from './WarehouseTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function WarehouseTable() {
  const revision = useAppSelector(selectWarehouseListRevision);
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

  const list = useServerList(
    ['warehouses', revision],
    columns,
    getWarehouses,
    (data) => data.total
  );
  useEffect(() => {
    if (list.data)
      dispatch(
        hydrateWarehouseData({
          success: true,
          message: '',
          warehouses: list.data.items,
          transfers: []
        })
      );
  }, [dispatch, list.data]);

  return (
    <>
      <DataListTable<Warehouse, { onRefresh: () => Promise<void> }>
        ariaLabel={t('warehouse.listTitle')}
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
        actionComponent={WarehouseTableActions}
        actionProps={{ onRefresh: list.refresh }}
      />
      {can('warehouse_create_edit.create') || can('warehouse_create_edit.update') ? (
        <WarehouseFormDialog />
      ) : null}
      {can('warehouses.delete') ? <WarehouseDeleteDialog /> : null}
    </>
  );
}
