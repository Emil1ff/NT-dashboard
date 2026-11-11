'use client';

import { toast } from 'sonner';
import type { ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchWarehouseData,
  openWarehouseCreate,
  selectWarehouseListStatus
} from '@core/store/slices/warehouseSlice';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Warehouse } from '@services/api/warehouse/warehouseTypes';

export function WarehouseTableActions({
  table: _table
}: {
  table: ReactTable<DataTableFeatures, Warehouse, unknown>;
}) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectWarehouseListStatus);
  const { t } = useI18n();

  async function refresh() {
    try {
      await dispatch(fetchWarehouseData()).unwrap();
      toast.success(t('warehouse.refresh.success'));
    } catch {
      toast.error(t('warehouse.refresh.error'));
    }
  }

  return (
    <DataTableActionGroup>
      <Button onClick={() => dispatch(openWarehouseCreate())}>
        <Icons.add data-icon='inline-start' aria-hidden='true' />
        {t('warehouse.add')}
      </Button>
      <Button variant='outline' disabled={status === 'loading'} onClick={refresh}>
        <Icons.refresh
          data-icon='inline-start'
          className={status === 'loading' ? 'motion-safe:animate-spin' : undefined}
        />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
