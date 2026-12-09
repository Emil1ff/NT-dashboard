'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  openSupplierCreate,
  openSupplierImport,
  selectSupplierListStatus
} from '@core/store/slices/supplierSlice';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Supplier } from '@services/api/supplier/supplierTypes';
import type { ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { supplierListColumns } from '@core/access/accessConfig';

interface Props {
  table: ReactTable<DataTableFeatures, Supplier, unknown>;
  onRefresh: () => Promise<void>;
}

const exportColumns: Array<{
  key: keyof Pick<Supplier, 'firstName' | 'lastName' | 'email' | 'phone' | 'status'>;
  label: TranslationKey;
}> = [
  { key: 'firstName', label: 'customer.field.firstName' },
  { key: 'lastName', label: 'customer.field.lastName' },
  { key: 'email', label: 'customer.field.email' },
  { key: 'phone', label: 'customer.field.phone' },
  { key: 'status', label: 'customer.field.status' }
];

export function SupplierTableActions({ table, onRefresh }: Props) {
  const dispatch = useAppDispatch();
  const listStatus = useAppSelector(selectSupplierListStatus);
  const { locale, t } = useI18n();
  const { can, canNavigate } = useAccess();
  const permittedColumns = exportColumns.filter(({ key }) => can(supplierListColumns[key]));
  const exportFormats = (
    [
      ['csv', 'suppliers.fields.csv.view'],
      ['excel', 'suppliers.fields.excel.view'],
      ['pdf', 'suppliers.fields.pdf.view'],
      ['print', 'suppliers.fields.print.view']
    ] as const
  )
    .filter(([, permission]) => can(permission))
    .map(([format]) => format);

  async function refresh() {
    try {
      await onRefresh();
      toast.success(t('supplier.refresh.success'));
    } catch {
      toast.error(t('supplier.refresh.error'));
    }
  }

  return (
    <DataTableActionGroup>
      {canNavigate('suppliers.create') ? (
        <Button onClick={() => dispatch(openSupplierCreate())}>
          <Icons.add data-icon='inline-start' aria-hidden='true' />
          {t('supplier.add')}
        </Button>
      ) : null}
      {can('suppliers.import') && can('suppliers.fields.import_button.view') ? (
        <Button variant='outline' onClick={() => dispatch(openSupplierImport())}>
          <Icons.upload data-icon='inline-start' aria-hidden='true' />
          {t('supplier.import.action')}
        </Button>
      ) : null}
      {exportFormats.length > 0 && permittedColumns.length > 0 ? (
        <DataTableExportButtons<Supplier>
          table={table}
          columns={permittedColumns.map((column) => ({
            label: t(column.label),
            getValue: (supplier) => supplier[column.key]
          }))}
          fileName='suppliers'
          title={t('supplier.listTitle')}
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
      {can('suppliers.fields.reload.view') ? (
        <Button variant='outline' disabled={listStatus === 'loading'} onClick={refresh}>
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
