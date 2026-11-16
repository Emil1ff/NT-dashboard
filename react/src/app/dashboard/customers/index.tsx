import { CustomerPage } from '@features/commerce/customer/components/CustomerPage';
import { CustomerProvider } from '@features/commerce/customer/providers/CustomerProvider';
import { getCustomers } from '@services/api/customer/customerApi';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('customer.listTitle') }) };
}

export default async function CustomersPage() {
  const data = await getCustomers();

  return (
    <CustomerProvider data={data}>
      <CustomerPage />
    </CustomerProvider>
  );
}
