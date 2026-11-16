import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesReturnsListPage } from '@features/commerce/sales-returns/list/components/SalesReturnsListPage';
import { getSalesReturns } from '@services/api/salesReturn/salesReturnApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('salesReturns.list.title') }) };
}

export default async function SalesReturnsListRoute() {
  return <SalesReturnsListPage data={await getSalesReturns('list')} />;
}
