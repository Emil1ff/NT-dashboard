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
import { UserFormSheet, UserFormSheetTrigger } from '../UserFormSheet';
import { UserTableActions } from './UserTableActions';
import { UserDeleteDialog } from './UserActions';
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
  new Set(['name', 'email', 'phone', 'status'])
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
  const { can, canNavigate } = useAccess();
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
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [perPage] = useQueryState('perPage', parseAsInteger.withDefault(20));
  const [sorting] = useQueryState('sort', sortingParser);
  const [queryFilters] = useQueryStates(queryParsers);
  const [roleOptions, setRoleOptions] = useState<string[]>([]);
  const filters = useMemo<UserFilters>(() => {
    const search =
      listAccess.name && listAccess.search ? filterValues(queryFilters.name)[0] : undefined;
    const roles = listAccess.role ? filterValues(queryFilters.role) : [];
    const selectedStatus = listAccess.status ? filterValues(queryFilters.status)[0] : undefined;
    const visibleSorting = sorting.filter(
      ({ id }) =>
        (id === 'name' && listAccess.name) ||
        (id === 'email' && listAccess.email) ||
        (id === 'phone' && listAccess.phone) ||
        (id === 'status' && listAccess.status)
    );

    return {
      page: Math.max(1, page),
      limit: Math.min(100, Math.max(1, perPage)),
      search: search || undefined,
      roles: roles.length > 0 ? roles : undefined,
      status:
        selectedStatus === 'active' || selectedStatus === 'inactive'
          ? (selectedStatus as UserStatus)
          : undefined,
      sorting: visibleSorting.length ? visibleSorting : undefined
    };
  }, [listAccess, page, perPage, queryFilters, sorting]);
  const listKey = getUserListKey(filters);
  const pageCount = Math.max(1, Math.ceil(total / Math.max(1, responseLimit)));
  const currentListLoaded = loadedListKey === listKey;
  const outsidePage = currentListLoaded && status === 'succeeded' && page > pageCount;
  const canLoadRoleOptions = canViewTable && listAccess.role && canNavigate('roles');

  useEffect(() => {
    if (!canViewTable || currentListLoaded) return;
    void dispatch(fetchUsers(filters));
  }, [canViewTable, currentListLoaded, dispatch, filters]);

  useEffect(() => {
    if (canViewTable && outsidePage) void setPage(pageCount);
  }, [canViewTable, outsidePage, pageCount, setPage]);

  useEffect(() => {
    if (!canLoadRoleOptions) return;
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
  }, [canLoadRoleOptions]);

  const roles = useMemo(
    () =>
      canLoadRoleOptions && roleOptions.length > 0 ? roleOptions : users.map((user) => user.role),
    [canLoadRoleOptions, roleOptions, users]
  );
  const columns = useMemo(() => getUserColumns(t, roles, listAccess), [listAccess, roles, t]);

  if (!canViewTable) {
    return (
      <>
        {can('user_create_edit.create') && (
          <div className='mb-3 flex justify-end'>
            <UserFormSheetTrigger />
          </div>
        )}
        <div className='grid min-h-72 place-items-center rounded-lg border text-sm text-muted-foreground'>
          {t('common.noAccess')}
        </div>
      </>
    );
  }

  return (
    <>
      <DataListTable<User, { filters: UserFilters }>
        ariaLabel={t('user.listTitle')}
        fillRows
        loading={!currentListLoaded || outsidePage || status === 'idle' || status === 'loading'}
        error={currentListLoaded && status === 'failed' ? (error ?? t('common.error')) : ''}
        onRetry={() => void dispatch(fetchUsers(filters))}
        options={{
          data: users,
          columns,
          mode: 'server',
          pageCount,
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
      <UserDeleteDialog />
      {selectedUser && can('user_create_edit.update') &&
        (selectedUser.abilities?.update ?? selectedUser.abilities === undefined) ? (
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
