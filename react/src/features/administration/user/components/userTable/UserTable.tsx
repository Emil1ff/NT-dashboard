'use client';
import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectUsers } from '@core/store/slices/userSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { User } from '@services/api/user/userTypes';
import { getUserColumns } from './UserColumns';
import { UserTableActions } from './UserTableActions';

export function UserTable() {
  const users = useAppSelector(selectUsers);
  const { t } = useI18n();
  const roles = useMemo(() => users.map((user) => user.role), [users]);
  const columns = useMemo(() => getUserColumns(t, roles), [roles, t]);
  return (
    <DataListTable<User>
      ariaLabel={t('user.listTitle')}
      fillRows
      options={{
        data: users,
        columns,
        mode: 'client',
        shallow: true,
        debounceMs: 300,
        initialState: {
          pagination: { pageIndex: 0, pageSize: 20 },
          columnPinning: { start: [], end: ['actions'] }
        }
      }}
      actionComponent={UserTableActions}
    />
  );
}
export function UserTableSkeleton() {
  return <div className='bg-muted h-96 animate-pulse rounded-lg' />;
}
