import PageContainer from '@core/layout/PageContainer';
import UserListingPage from '@features/user/components/UserListing';
import { searchParamsCache } from '@shared/lib/searchParams';
import type { SearchParams } from 'nuqs/server';
import { getServerI18n } from '@core/i18n/serverI18n';
import { getUsersInfoContent } from '@features/user/infoContent';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('user.listTitle') }) };
}

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function UsersPage(props: PageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('user.listTitle')}
      infoContent={getUsersInfoContent(t)}
      scrollMode='contained'
    >
      <UserListingPage />
    </PageContainer>
  );
}
