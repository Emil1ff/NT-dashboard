import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesReturnsListPage } from '@features/commerce/sales-returns/list/components/SalesReturnsListPage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('salesReturns.requests.title') }) };
}

export default function SalesReturnsRequestsPage() {
  return <SalesReturnsListPage kind='requests' />;
}
