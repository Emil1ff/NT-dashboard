'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import type { RequestedPermissionKey } from '@core/access/accessConfig';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { fetchUsers, selectUserListStatus } from '@core/store/slices/userSlice';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { User } from '@services/api/user/userTypes';
import type { UserFilters } from '@services/api/user/userTypes';
import type { ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';
import { UserFormSheetTrigger } from '../UserFormSheet';
import { getRoleLabel } from './UserOptions';
import { useAccess } from '@core/access/AccessProvider';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface UserTableActionsProps {
  table: ReactTable<DataTableFeatures, User, unknown>;
  filters: UserFilters;
}

interface ExportColumn {
  key: keyof Pick<User, 'first_name' | 'email' | 'phone' | 'role' | 'status'>;
  label: TranslationKey;
  permission: RequestedPermissionKey;
}

const exportColumns: ExportColumn[] = [
  {
    key: 'first_name',
    label: 'customer.field.firstName',
    permission: 'users.fields.list_name.view'
  },
  { key: 'email', label: 'customer.field.email', permission: 'users.fields.list_email.view' },
  { key: 'phone', label: 'customer.field.phone', permission: 'users.fields.list_phone.view' },
  { key: 'role', label: 'user.role', permission: 'users.fields.list_role.view' },
  { key: 'status', label: 'customer.field.status', permission: 'users.fields.list_status.view' }
];

function getExportValue(user: User, column: ExportColumn, t: Translate): unknown {
  if (column.key === 'role') return getRoleLabel(user.role);
  if (column.key === 'status') {
    return t(user.status === 'active' ? 'customer.status.active' : 'customer.status.inactive');
  }
  return user[column.key];
}

export function UserTableActions({ table, filters }: UserTableActionsProps) {
  const dispatch = useAppDispatch();
  const listStatus = useAppSelector(selectUserListStatus);
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const allowedExportColumns = exportColumns.filter((column) => can(column.permission));
  const exportFormats = (
    [
      ['csv', 'users.fields.list_button_csv.view'],
      ['excel', 'users.fields.list_button_excel.view'],
      ['pdf', 'users.fields.list_button_pdf.view'],
      ['print', 'users.fields.list_button_print.view']
    ] as const
  )
    .filter(([, permission]) => can(permission))
    .map(([format]) => format);
  async function refreshUsers(): Promise<void> {
    try {
      await dispatch(fetchUsers(filters)).unwrap();
      toast.success(t('user.refresh.success'));
    } catch {
      toast.error(t('user.refresh.error'));
    }
  }

  return (
    <DataTableActionGroup>
      {can('user_create_edit.create') ? <UserFormSheetTrigger /> : null}
      {exportFormats.length > 0 && allowedExportColumns.length > 0 ? (
        <DataTableExportButtons<User>
          table={table}
          columns={allowedExportColumns.map((column) => ({
            label: t(column.label),
            getValue: (user) => getExportValue(user, column, t)
          }))}
          fileName='users'
          title={t('user.listTitle')}
          locale={locale}
          labels={{
            csv: t('customer.toolbar.csv'),
            excel: t('customer.toolbar.excel'),
            pdf: t('customer.toolbar.pdf'),
            print: t('customer.toolbar.print')
          }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
          formats={exportFormats}
        />
      ) : null}
      {can('users.fields.list_button_reload.view') ? (
        <Button variant='outline' disabled={listStatus === 'loading'} onClick={refreshUsers}>
          <Icons.refresh
            data-icon='inline-start'
            className={listStatus === 'loading' ? 'motion-safe:animate-spin' : undefined}
          />
          {t('customer.toolbar.refresh')}
        </Button>
      ) : null}
    </DataTableActionGroup>
  );
}
