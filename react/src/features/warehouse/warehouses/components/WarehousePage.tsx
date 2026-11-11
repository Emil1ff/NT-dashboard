'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { WarehouseTable } from './warehouseTable/WarehouseTable';

export function WarehousePage() {
  const { t } = useI18n();

  return (
    <PageContainer pageTitle={t('warehouse.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <WarehouseTable />
      </div>
    </PageContainer>
  );
}
