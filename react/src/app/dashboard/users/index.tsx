import PageContainer from '@core/layout/PageContainer';
import loadUserListing from '@features/administration/user/components/UserListing';
import { getServerI18n } from '@core/i18n/serverI18n';
import { getUsersInfoContent } from '@features/administration/user/infoContent';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('user.listTitle') }) };
}

export default async function UsersPage() {
  const { t } = await getServerI18n();
  const listing = await loadUserListing();

  return (
    <PageContainer
      pageTitle={t('user.listTitle')}
      infoContent={getUsersInfoContent(t)}
      scrollMode='contained'
    >
      {listing}
    </PageContainer>
  );
}
