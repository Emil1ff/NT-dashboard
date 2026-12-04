'use client';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeUserForm,
  fetchUsers,
  getUserListKey,
  selectSelectedUser,
  selectUserError,
  selectUserFormMode,
  selectUserLimit,
  selectUserListKey,
  selectUserListStatus,
  selectUserTotal,
  selectUsers
} from '@core/store/slices/userSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { getUserRoleOptions } from '@services/api/user/userApi';
import type { User, UserFilters, UserStatus } from '@services/api/user/userTypes';
import { getUserColumns, type UserListAccess } from './UserColumns';
import { UserFormSheet } from '../UserFormSheet';
import { UserTableActions } from './UserTableActions';
import { useAccess } from '@core/access/AccessProvider';
import { parseAsInteger, useQueryState, useQueryStates } from 'nuqs';
import { getColumnFilterParser, getSortingStateParser } from '@shared/lib/dataTableParsers';
import type { ColumnFilterItem } from '@shared/lib/dataTableTypes';

const queryParsers = {
  name: getColumnFilterParser('name', 'text'),
  role: getColumnFilterParser('role', 'multiSelect'),
  status: getColumnFilterParser('status', 'select')
};
const sortingParser = getSortingStateParser(
  new Set(['name', 'email', 'phone', 'role', 'status'])
).withDefault([]);

function filterValues(filters: ColumnFilterItem[]): string[] {
  return filters.flatMap((filter) =>
    Array.isArray(filter.value) ? filter.value : filter.value ? [filter.value] : []
  );
}

export function UserTable() {
  const users = useAppSelector(selectUsers);
  const selectedUser = useAppSelector(selectSelectedUser);
  const formMode = useAppSelector(selectUserFormMode);
  const status = useAppSelector(selectUserListStatus);
  const error = useAppSelector(selectUserError);
  const total = useAppSelector(selectUserTotal);
  const responseLimit = useAppSelector(selectUserLimit);
  const loadedListKey = useAppSelector(selectUserListKey);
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
  const [page] = useQueryState('page', parseAsInteger.withDefault(1));
  const [perPage] = useQueryState('perPage', parseAsInteger.withDefault(20));
  const [sorting] = useQueryState('sort', sortingParser);
  const [queryFilters] = useQueryStates(queryParsers);
  const [roleOptions, setRoleOptions] = useState<string[]>([]);
  const filters = useMemo<UserFilters>(() => {
    const search = filterValues(queryFilters.name)[0];
    const roles = filterValues(queryFilters.role);
    const selectedStatus = filterValues(queryFilters.status)[0];
    const firstSort = sorting[0];

    return {
      page: Math.max(1, page),
      limit: Math.max(1, perPage),
      search: search || undefined,
      roles: roles.length > 0 ? roles : undefined,
      status:
        selectedStatus === 'active' || selectedStatus === 'inactive'
          ? (selectedStatus as UserStatus)
          : undefined,
      sort: firstSort ? `${firstSort.id}.${firstSort.desc ? 'desc' : 'asc'}` : undefined
    };
  }, [page, perPage, queryFilters, sorting]);
  const listKey = getUserListKey(filters);

  useEffect(() => {
    if (loadedListKey === listKey) return;
    void dispatch(fetchUsers(filters));
  }, [dispatch, filters, listKey, loadedListKey]);

  useEffect(() => {
    let active = true;
    void getUserRoleOptions()
      .then((options) => {
        if (active) setRoleOptions(options.map((option) => option.value));
      })
      .catch(() => {
        if (active) setRoleOptions([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const roles = useMemo(
    () => (roleOptions.length > 0 ? roleOptions : users.map((user) => user.role)),
    [roleOptions, users]
  );
  const columns = useMemo(() => getUserColumns(t, roles, listAccess), [listAccess, roles, t]);

  if (!canViewTable) {
    return (
      <div className='grid min-h-72 place-items-center rounded-lg border text-sm text-muted-foreground'>
        {t('common.noAccess')}
      </div>
    );
  }

  return (
    <>
      <DataListTable<User, { filters: UserFilters }>
        ariaLabel={t('user.listTitle')}
        fillRows
        loading={status === 'idle' || status === 'loading'}
        error={status === 'failed' ? (error ?? t('common.error')) : ''}
        onRetry={() => void dispatch(fetchUsers(filters))}
        options={{
          data: users,
          columns,
          mode: 'server',
          pageCount: Math.max(1, Math.ceil(total / Math.max(1, responseLimit))),
          shallow: true,
          debounceMs: 300,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
        showViewOptions={canViewTable}
        actionComponent={UserTableActions}
        actionProps={{ filters }}
      />
      {selectedUser && can('user_create_edit.update') ? (
        <UserFormSheet
          key={selectedUser.id}
          user={selectedUser}
          open={formMode === 'edit'}
          onOpenChange={(open) => {
            if (!open) dispatch(closeUserForm());
          }}
        />
      ) : null}
    </>
  );
}
export function UserTableSkeleton() {
  return <div className='bg-muted h-96 animate-pulse rounded-lg' />;
}
