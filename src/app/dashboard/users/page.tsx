import PageContainer from '@core/layout/PageContainer';
import UserListingPage from '@features/user/components/UserListing';
import { searchParamsCache } from '@shared/lib/searchParams';
import type { SearchParams } from 'nuqs/server';

export const metadata = {
  title: 'Dashboard: İdarəetmə'
};

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function UsersPage(props: PageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer pageTitle='İstifadəçilər' scrollMode='contained'>
      <UserListingPage />
    </PageContainer>
  );
}
