'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { useAppSelector } from '@core/store/hooks';
import { selectWarehouseTransfers } from '@core/store/slices/warehouseSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { WarehouseTransfer } from '@services/api/warehouse/warehouseTypes';
import { getWarehouseTransferColumns } from './warehouseTable/WarehouseTransferColumns';

export function WarehouseTransferPage() {
  const { t } = useI18n();
  const transfers = useAppSelector(selectWarehouseTransfers);
  const columns = useMemo(() => getWarehouseTransferColumns(t), [t]);

  return (
    <PageContainer pageTitle={t('warehouse.transfer.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<WarehouseTransfer>
          ariaLabel={t('warehouse.transfer.title')}
          fillRows
          options={{
            data: transfers,
            columns,
            mode: 'client',
            shallow: true,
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
