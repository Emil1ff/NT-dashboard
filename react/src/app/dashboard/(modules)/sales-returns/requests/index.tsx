import { getServerI18n } from '@core/i18n/serverI18n';
import { SalesReturnPage } from '@features/salesReturn/components/SalesReturnPage';
import { getSalesReturns } from '@services/api/salesReturn/salesReturnApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('salesReturns.requests.title') }) };
}

export default async function SalesReturnsRequestsPage() {
  return (
    <SalesReturnPage
      key='sales-return-requests'
      kind='requests'
      data={await getSalesReturns('requests')}
    />
  );
}
