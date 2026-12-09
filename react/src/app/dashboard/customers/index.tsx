import { CustomerPage } from '@features/commerce/customer/components/CustomerPage';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('customer.listTitle') }) };
}

export default async function CustomersPage() {
  return <CustomerPage />;
}
