import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesReturnPage } from '@features/salesReturn/components/SalesReturnPage';
import { getSalesReturns } from '@services/api/salesReturn/salesReturnApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('salesReturns.list.title') }) };
}

export default async function SalesReturnsListPage() {
  return (
    <SalesReturnPage key='sales-returns-list' kind='list' data={await getSalesReturns('list')} />
  );
}
