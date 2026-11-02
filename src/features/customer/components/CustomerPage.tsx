'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { CustomerTable } from './customerTable/CustomerTable';

export function CustomerPage() {
  const { t } = useI18n();

  return (
    <PageContainer pageTitle={t('customer.title')} scrollMode='contained'>
      <CustomerTable />
    </PageContainer>
  );
}
