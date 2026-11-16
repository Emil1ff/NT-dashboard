import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesReturnRequestsPage } from '@features/commerce/sales-returns/requests/components/SalesReturnRequestsPage';
import { getSalesReturns } from '@services/api/salesReturn/salesReturnApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('salesReturns.requests.title') }) };
}

export default async function SalesReturnsRequestsPage() {
  return <SalesReturnRequestsPage data={await getSalesReturns('requests')} />;
}
