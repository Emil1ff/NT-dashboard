import { getUsers } from '@services/api/user/userApi';
import { UserProvider } from '@features/administration/user/providers/UserProvider';
import { UserTable } from './userTable/UserTable';

export default async function loadUserListing() {
  const filters = { page: 1, limit: 10000 };
  const data = await getUsers(filters);
  return (
    <UserProvider filters={filters} data={data}>
      <UserTable />
    </UserProvider>
  );
}
