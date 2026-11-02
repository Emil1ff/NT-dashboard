import { getUsers } from '@services/api/user/userApi';
import { UserProvider } from '@features/user/components/UserProvider';
import { searchParamsCache } from '@shared/lib/searchParams';
import { UserTable } from './userTable/UserTable';

export default async function UserListingPage() {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = searchParamsCache.get('perPage');
  const roles = searchParamsCache.get('role');
  const sort = searchParamsCache.get('sort');

  const filters = {
    page,
    limit: pageLimit,
    ...(search && { search }),
    ...(roles && { roles }),
    ...(sort.length > 0 && { sort: JSON.stringify(sort) })
  };

  const data = await getUsers(filters);

  return (
    <UserProvider filters={filters} data={data}>
      <UserTable />
    </UserProvider>
  );
}
