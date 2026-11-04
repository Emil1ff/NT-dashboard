'use client';
import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectUsers } from '@core/store/slices/userSlice';
import { DataTable } from '@shared/components/dataTable/DataTable';
import { DataTableToolbar } from '@shared/components/dataTable/DataTableToolbar';
import { useDataTable } from '@shared/hooks/useDataTable';
import { getUserColumns } from './UserColumns';
import { UserTableActions } from './UserTableActions';

export function UserTable() {
  const users = useAppSelector(selectUsers);
  const { t } = useI18n();
  const columns = useMemo(() => getUserColumns(t), [t]);
  const { table } = useDataTable({
    data: users,
    columns,
    mode: 'client',
    shallow: true,
    debounceMs: 300,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 20 },
      columnPinning: { start: [], end: ['actions'] }
    }
  });
  return (
    <DataTable table={table} fillRows aria-label={t('user.listTitle')}>
      <DataTableToolbar table={table}>
        <UserTableActions table={table} />
      </DataTableToolbar>
    </DataTable>
  );
}
export function UserTableSkeleton() {
  return <div className='bg-muted h-96 animate-pulse rounded-lg' />;
}
