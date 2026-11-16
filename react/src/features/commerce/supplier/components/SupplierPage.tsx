'use client';

import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { SupplierTable } from './supplierTable/SupplierTable';

export function SupplierPage() {
  const { t } = useI18n();

  return (
    <PageContainer pageTitle={t('supplier.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <SupplierTable />
      </div>
    </PageContainer>
  );
}
