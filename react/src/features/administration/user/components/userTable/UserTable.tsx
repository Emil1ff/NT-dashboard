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
import { getUserColumns, type UserListAccess } from './UserColumns';
import { UserTableActions } from './UserTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function UserTable() {
  const users = useAppSelector(selectUsers);
  const status = useAppSelector(selectUserListStatus);
  const error = useAppSelector(selectUserError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const canViewTable = can('users.fields.list_table.view');
  const listAccess = useMemo<UserListAccess>(
    () => ({
      search: can('users.fields.list_search.view'),
      rowNumber: can('users.fields.list_row_number.view'),
      avatar: can('users.fields.list_avatar.view'),
      name: can('users.fields.list_name.view'),
      email: can('users.fields.list_email.view'),
      phone: can('users.fields.list_phone.view'),
      role: can('users.fields.list_role.view'),
      status: can('users.fields.list_status.view'),
      actions: can('users.fields.list_actions.view')
    }),
    [can]
  );
  const roles = useMemo(() => users.map((user) => user.role), [users]);
  const columns = useMemo(
    () => getUserColumns(t, roles, listAccess),
    [listAccess, roles, t]
  );

  if (!canViewTable) {
    return (
      <div className='grid min-h-72 place-items-center rounded-lg border text-sm text-muted-foreground'>
        {t('common.noAccess')}
      </div>
    );
  }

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
      showViewOptions={canViewTable}
      actionComponent={UserTableActions}
    />
  );
}
export function UserTableSkeleton() {
  return <div className='bg-muted h-96 animate-pulse rounded-lg' />;
}
