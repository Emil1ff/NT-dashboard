import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesCheckoutPage } from '@features/commerce/sales/components/SalesCheckoutPage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('sales.checkout.orderTitle') }) };
}

export default function AccountingOrderSalesCreatePage() {
  return <SalesCheckoutPage mode='ordered' />;
}
