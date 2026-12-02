'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { fetchCustomers, selectCustomerListStatus } from '@core/store/slices/customerSlice';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Customer } from '@services/api/customer/customerTypes';
import type { ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';
import { CustomerFormDialog } from '../CustomerFormDialog';
import { useAccess } from '@core/access/AccessProvider';

interface CustomerTableActionsProps {
  table: ReactTable<DataTableFeatures, Customer, unknown>;
}

interface ExportColumn {
  key: keyof Pick<Customer, 'firstName' | 'lastName' | 'email' | 'phone' | 'company' | 'status'>;
  label: TranslationKey;
}

const exportColumns: ExportColumn[] = [
  { key: 'firstName', label: 'customer.field.firstName' },
  { key: 'lastName', label: 'customer.field.lastName' },
  { key: 'email', label: 'customer.field.email' },
  { key: 'phone', label: 'customer.field.phone' },
  { key: 'company', label: 'customer.field.company' },
  { key: 'status', label: 'customer.field.status' }
];

export function CustomerTableActions({ table }: CustomerTableActionsProps) {
  const dispatch = useAppDispatch();
  const listStatus = useAppSelector(selectCustomerListStatus);
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const exportFormats = (
    [
      ['csv', 'customers.fields.csv.view'],
      ['excel', 'customers.fields.excel.view'],
      ['pdf', 'customers.fields.pdf.view'],
      ['print', 'customers.fields.print.view']
    ] as const
  )
    .filter(([, permission]) => can(permission))
    .map(([format]) => format);

  async function refreshCustomers(): Promise<void> {
    try {
      await dispatch(fetchCustomers()).unwrap();
      toast.success(t('customer.refresh.success'));
    } catch {
      toast.error(t('customer.refresh.error'));
    }
  }

  return (
    <DataTableActionGroup>
      {can('customer_create_edit.create') ? <CustomerFormDialog /> : null}
      {exportFormats.length > 0 ? (
        <DataTableExportButtons<Customer>
          table={table}
          columns={exportColumns.map((column) => ({
            label: t(column.label),
            getValue: (customer) => customer[column.key]
          }))}
          fileName='customers'
          title={t('customer.listTitle')}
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
      {can('customers.fields.reload.view') ? (
        <Button variant='outline' disabled={listStatus === 'loading'} onClick={refreshCustomers}>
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
