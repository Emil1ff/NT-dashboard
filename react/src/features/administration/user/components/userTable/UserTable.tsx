'use client';
import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchUsers,
  selectUserError,
  selectUserListStatus,
  selectUsers
} from '@core/store/slices/userSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { User } from '@services/api/user/userTypes';
import { getUserColumns } from './UserColumns';
import { UserTableActions } from './UserTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function UserTable() {
  const users = useAppSelector(selectUsers);
  const status = useAppSelector(selectUserListStatus);
  const error = useAppSelector(selectUserError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const roles = useMemo(() => users.map((user) => user.role), [users]);
  const columns = useMemo(
    () =>
      getUserColumns(t, roles).filter(
        (column) => column.id !== 'actions' || can('users.fields.list_actions.view')
      ),
    [can, roles, t]
  );
  return (
    <DataListTable<User>
      ariaLabel={t('user.listTitle')}
      fillRows
      loading={status === 'idle' || status === 'loading'}
      error={status === 'failed' ? (error ?? t('common.error')) : ''}
      onRetry={() => void dispatch(fetchUsers({ page: 1, limit: 10_000 }))}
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
